import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { TestQuery } from "@/test/query-client";
import { QUESTIONS } from "@/lib/enem/catalog.server";
import { toggleSavedQuestion, useSavedQuestions } from "@/lib/enem/saved-questions";
import { Route } from "@/routes/_volta.questoes";

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({ state: { profile: {} } }),
}));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

it("mantém os filtros e a página ao abrir uma questão e voltar ao banco", async () => {
  const root = createRootRoute({
    staticData: { sitemap: false },
    component: () => (
      <TestQuery>
        <PracticeProvider owner="guest:bank-navigation-test" hasPlus={false}>
          <Outlet />
        </PracticeProvider>
      </TestQuery>
    ),
  });
  const shell = createRoute({
    getParentRoute: () => root,
    id: "/_volta",
    staticData: { sitemap: false },
  });
  // Attach the production file route to a minimal shell so the test exercises its real navigation.
  const definition = {
    ...Route.options,
    getParentRoute: () => shell,
    id: "/questoes",
    path: "/questoes",
  };
  const questions = Route.update(definition);
  const history = createMemoryHistory({
    initialEntries: ["/questoes?area=Matem%C3%A1tica"],
  });
  // Simulate a bank view saved by a previous version, before the in-app filter existed.
  history.replace(history.location.href, {
    focliEnemBank: {
      filters: { query: "", area: "Matemática", subject: "", year: "2024", application: "" },
      day: "2",
      status: "new",
      page: 1,
    },
  });
  const router = createRouter({
    routeTree: root.addChildren([shell.addChildren([questions])]),
    history,
  });

  render(<RouterProvider router={router} />);
  await screen.findByRole("heading", { name: "Banco de questões oficiais do ENEM" });
  expect(screen.getByText(/3\.100\+ questões/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Redação" })).not.toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Premium/);

  const area = screen.getByRole("combobox", { name: "Área" });
  const year = screen.getByRole("combobox", { name: "Ano" });
  const day = screen.getByRole("combobox", { name: "Dia" });
  const status = screen.getByRole("combobox", { name: "Status" });
  const searchbox = screen.getByRole("searchbox", { name: "Buscar questão" });
  const promptFilter = () => screen.getByRole("checkbox", { name: "Com enunciado no Focli" });
  expect(area).toHaveValue("Matemática");
  expect(year).toHaveValue("2024");
  expect(day).toHaveValue("2");
  expect(status).toHaveValue("new");
  expect(promptFilter()).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Salvas" })).not.toBeChecked();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Regular" }));
  });
  await act(async () => {
    fireEvent.change(searchbox, { target: { value: "ENEM 2024" } });
  });

  fireEvent.click(screen.getByRole("button", { name: /próxima/i }));
  await screen.findByText(/^Página 2 de/);
  expect(history.length).toBe(1);
  expect(decodeURIComponent(history.location.search)).not.toContain("ENEM");

  const solve = screen.getAllByRole("link", { name: /resolver/i })[0]!;
  const questionTitle = within(solve.closest("li")!).getByRole("heading", {
    level: 3,
  }).textContent!;
  fireEvent.click(solve);
  await screen.findByRole("heading", { name: questionTitle, level: 1 });
  expect(history.length).toBe(2);
  expect(decodeURIComponent(history.location.search)).not.toContain("ENEM");

  const expectRestoredBank = async () => {
    await screen.findByText(/^Página 2 de/);
    expect(screen.getByRole("combobox", { name: "Área" })).toHaveValue("Matemática");
    expect(screen.getByRole("combobox", { name: "Ano" })).toHaveValue("2024");
    expect(screen.getByRole("combobox", { name: "Dia" })).toHaveValue("2");
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue("new");
    expect(screen.getByRole("searchbox", { name: "Buscar questão" })).toHaveValue("ENEM 2024");
    expect(screen.getByRole("button", { name: "Regular" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: questionTitle, level: 3 })).toBeInTheDocument();
  };

  await act(async () => {
    history.back();
  });
  await expectRestoredBank();
  await act(async () => {
    history.forward();
  });
  await screen.findByRole("heading", { name: questionTitle, level: 1 });

  fireEvent.click(screen.getByRole("link", { name: "Voltar ao banco" }));
  await expectRestoredBank();
  expect(history.length).toBe(2);
  expect(new URLSearchParams(history.location.search).has("questao")).toBe(false);

  await act(async () => {
    fireEvent.click(promptFilter());
  });
  await waitFor(() => {
    expect(screen.queryAllByText("Enunciado no PDF")).toHaveLength(0);
  });
  expect(history.location.state.focliEnemBank).toMatchObject({ inAppPrompt: true, page: 1 });
  expect(history.length).toBe(2);

  const inAppSolve = screen.getAllByRole("link", { name: /resolver/i })[0]!;
  const inAppTitle = within(inAppSolve.closest("li")!).getByRole("heading", {
    level: 3,
  }).textContent!;
  fireEvent.click(inAppSolve);
  await screen.findByRole("heading", { name: inAppTitle, level: 1 });
  fireEvent.click(screen.getByRole("link", { name: "Voltar ao banco" }));
  await screen.findByRole("heading", { name: inAppTitle, level: 3 });
  expect(promptFilter()).toBeChecked();
  expect(screen.queryByText("Enunciado no PDF")).not.toBeInTheDocument();

  fireEvent.click(promptFilter());
  await screen.findByText(/^Página 1 de/);
  expect(screen.getAllByText("Enunciado no PDF").length).toBeGreaterThan(0);

  const saveLabel = `Salvar questão: ${inAppTitle}`;
  fireEvent.click(screen.getByRole("button", { name: saveLabel }));
  expect(screen.getByRole("button", { name: saveLabel })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("checkbox", { name: "Salvas" }));
  await screen.findByRole("heading", { name: "Questões salvas" });
  await waitFor(() => expect(screen.getAllByRole("link", { name: /resolver/i })).toHaveLength(1));

  fireEvent.click(screen.getByRole("link", { name: `Resolver: ${inAppTitle}` }));
  await screen.findByRole("heading", { name: inAppTitle, level: 1 });
  const quizSave = screen.getByRole("button", { name: saveLabel });
  expect(quizSave).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(quizSave);
  expect(quizSave).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(quizSave);
  fireEvent.click(screen.getByRole("link", { name: "Voltar ao banco" }));
  await screen.findByRole("heading", { name: "Questões salvas" });
  const saved = screen.getByRole("checkbox", { name: "Salvas" });
  expect(saved).toBeChecked();
  const rowSave = screen.getByRole("button", { name: saveLabel });
  rowSave.focus();
  fireEvent.click(rowSave);
  expect(screen.getByText("Você ainda não salvou nenhuma questão.")).toBeInTheDocument();
  expect(saved).toHaveFocus();
});

it("isola questões salvas por conta e reage à alteração feita em outra aba", () => {
  const guestQuestion = QUESTIONS[0]!.id;
  const userQuestion = QUESTIONS[1]!.id;
  const { result, rerender } = renderHook(useSavedQuestions, { initialProps: "guest" });

  act(() => {
    expect(toggleSavedQuestion("guest", guestQuestion)).toBe(true);
  });
  expect(result.current).toEqual(new Set([guestQuestion]));
  rerender("user:synthetic-a");
  expect(result.current.size).toBe(0);

  act(() => {
    expect(toggleSavedQuestion("user:synthetic-a", userQuestion)).toBe(true);
  });
  expect(result.current).toEqual(new Set([userQuestion]));
  rerender("user:synthetic-b");
  expect(result.current.size).toBe(0);
  rerender("unavailable");
  expect(result.current.size).toBe(0);
  rerender("guest");
  expect(result.current).toEqual(new Set([guestQuestion]));

  const guestKey = Object.keys(localStorage).find((key) => key.endsWith(guestQuestion));
  if (!guestKey) throw new Error("Chave da questão salva ausente");
  act(() => {
    localStorage.removeItem(guestKey);
    window.dispatchEvent(new StorageEvent("storage", { key: guestKey, storageArea: localStorage }));
  });
  expect(result.current.size).toBe(0);
  rerender("user:synthetic-a");
  expect(result.current).toEqual(new Set([userQuestion]));
});
