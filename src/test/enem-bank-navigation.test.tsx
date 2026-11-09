import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { Route } from "@/routes/_volta.questoes";

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({ state: { profile: {} } }),
}));

afterEach(cleanup);

it("mantém os filtros e a página ao abrir uma questão e voltar ao banco", async () => {
  const root = createRootRoute({
    staticData: { sitemap: false },
    component: () => (
      <PracticeProvider owner="guest:bank-navigation-test" hasPlus={false}>
        <Outlet />
      </PracticeProvider>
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
    initialEntries: ["/questoes?area=Ci%C3%AAncias+da+Natureza"],
  });
  const router = createRouter({
    routeTree: root.addChildren([shell.addChildren([questions])]),
    history,
  });

  render(<RouterProvider router={router} />);
  await screen.findByRole("heading", { name: "Banco de questões" });

  const area = screen.getByRole("combobox", { name: "Área" });
  const year = screen.getByRole("combobox", { name: "Ano" });
  const day = screen.getByRole("combobox", { name: "Dia" });
  const status = screen.getByRole("combobox", { name: "Status" });
  const searchbox = screen.getByRole("searchbox", { name: "Buscar questão" });
  const digital = screen.getByRole("button", { name: "Digital" });
  expect(area).toHaveValue("Ciências da Natureza");
  await act(async () => {
    fireEvent.click(digital);
  });
  await act(async () => {
    fireEvent.change(year, { target: { value: "2022" } });
  });
  await act(async () => {
    fireEvent.change(day, { target: { value: "2" } });
  });
  await act(async () => {
    fireEvent.change(status, { target: { value: "new" } });
  });
  await act(async () => {
    fireEvent.change(searchbox, { target: { value: "ENEM 2022" } });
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
    expect(screen.getByRole("combobox", { name: "Área" })).toHaveValue("Ciências da Natureza");
    expect(screen.getByRole("combobox", { name: "Ano" })).toHaveValue("2022");
    expect(screen.getByRole("combobox", { name: "Dia" })).toHaveValue("2");
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue("new");
    expect(screen.getByRole("searchbox", { name: "Buscar questão" })).toHaveValue("ENEM 2022");
    expect(screen.getByRole("button", { name: "Digital" })).toHaveAttribute("aria-pressed", "true");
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

  fireEvent.change(screen.getByRole("combobox", { name: "Dia" }), { target: { value: "" } });
  await screen.findByText(/^Página 1 de/);
  expect(history.length).toBe(2);
});
