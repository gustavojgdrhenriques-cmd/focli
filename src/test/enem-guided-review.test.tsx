import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { TestQuery } from "@/test/query-client";
import { keyFor, readAttempts, writeAttempts, type Attempt } from "@/lib/enem/attempts";
import type { Question } from "@/lib/enem/catalog";
import { DAILY_MISSION, QUESTIONS } from "@/lib/enem/catalog.server";
import { Route as NotebookRoute } from "@/routes/_volta.caderno-de-erros";
import { Route as QuestionsRoute } from "@/routes/_volta.questoes";

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({ state: { profile: {} } }),
}));

const owner = "user:guided-review-test";

function SyntheticAccount({ children }: { children: ReactNode }) {
  const [attempts, setAttempts] = useState(() => readAttempts(window.localStorage, owner));
  return <PracticeProvider owner={owner} hasPlus remote={{
    ready: true, error: null, hasPlus: true, attempts, reload: () => {},
    record: async (attempt) => {
      const full = QUESTIONS.find((q) => q.id === attempt.questionId)!;
      const saved = { ...attempt, correct: attempt.selected === full.answer };
      const next = [...attempts, saved];
      writeAttempts(window.localStorage, owner, next);
      setAttempts(next);
      return { answerIndex: full.answer, explanation: full.explanation, correct: saved.correct };
    },
    solution: async (id) => {
      const full = QUESTIONS.find((q) => q.id === id)!;
      return { answerIndex: full.answer, explanation: full.explanation };
    },
  }}>{children}</PracticeProvider>;
}

afterEach(() => {
  cleanup();
  window.localStorage.removeItem(keyFor(owner));
});

function attempt(question: Question, date: number, correct = false): Attempt {
  return {
    questionId: question.id,
    selected: correct ? question.answer : (question.answer + 1) % 5,
    correct,
    at: `2025-01-0${date}T12:00:00.000Z`,
  };
}

it("revisa as pendências filtradas uma vez e volta ao caderno no mesmo recorte", async () => {
  const [first, second, outside] = [DAILY_MISSION[0]!, DAILY_MISSION[1]!, DAILY_MISSION[2]!];
  const corrected = QUESTIONS.find(
    (question) => question.area === "Matemática" && question !== first && question !== second,
  )!;
  writeAttempts(window.localStorage, owner, [
    attempt(outside, 1),
    attempt(corrected, 2),
    attempt(first, 3),
    attempt(second, 4),
    attempt(corrected, 5, true),
  ]);

  const root = createRootRoute({
    staticData: { sitemap: false },
    component: () => (
      <TestQuery>
        <SyntheticAccount>
          <Outlet />
        </SyntheticAccount>
      </TestQuery>
    ),
  });
  const shell = createRoute({
    getParentRoute: () => root,
    id: "/_volta",
    staticData: { sitemap: false },
  });
  const notebook = {
    ...NotebookRoute.options,
    getParentRoute: () => shell,
    id: "/caderno-de-erros",
    path: "/caderno-de-erros",
  };
  const questions = {
    ...QuestionsRoute.options,
    getParentRoute: () => shell,
    id: "/questoes",
    path: "/questoes",
  };
  const history = createMemoryHistory({ initialEntries: ["/caderno-de-erros"] });
  const router = createRouter({
    routeTree: root.addChildren([
      shell.addChildren([NotebookRoute.update(notebook), QuestionsRoute.update(questions)]),
    ]),
    history,
  });

  render(<RouterProvider router={router} />);
  await screen.findByRole("heading", { name: first.title, level: 3 });

  await act(async () => {
    fireEvent.change(screen.getByRole("combobox", { name: "Área" }), {
      target: { value: "Matemática" },
    });
  });
  await act(async () => {
    fireEvent.change(screen.getByRole("combobox", { name: "Revisão" }), {
      target: { value: "corrected" },
    });
  });
  expect(screen.getByRole("heading", { name: corrected.title, level: 3 })).toBeInTheDocument();
  expect(screen.queryByText("Revisar pendências →")).not.toBeInTheDocument();

  await act(async () => {
    fireEvent.change(screen.getByRole("combobox", { name: "Revisão" }), {
      target: { value: "pending" },
    });
  });
  expect(screen.queryByRole("heading", { name: outside.title, level: 3 })).not.toBeInTheDocument();
  fireEvent.click(screen.getByText("Revisar pendências →"));
  await screen.findByRole("heading", { name: first.title, level: 1 });
  expect(new URLSearchParams(history.location.search).get("sessao")).toBe("revisao");
  expect(history.location.state).toHaveProperty("focliEnemReview");
  expect(screen.queryByText("Próximo erro →")).not.toBeInTheDocument();

  fireEvent.click(screen.getAllByRole("radio")[(first.answer + 1) % 5]!);
  fireEvent.click(screen.getByRole("button", { name: /verificar nova tentativa/i }));
  await screen.findByText("Resposta incorreta");
  fireEvent.click(screen.getByText("Próximo erro →"));
  await screen.findByRole("heading", { name: second.title, level: 1 });

  fireEvent.click(screen.getAllByRole("radio")[second.answer]!);
  fireEvent.click(screen.getByRole("button", { name: /verificar nova tentativa/i }));
  await screen.findByText("Você chegou ao fim desta revisão.");
  expect(screen.queryByText("Próximo erro →")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("link", { name: "Voltar ao caderno →" }));
  await screen.findByRole("heading", { name: first.title, level: 3 });
  expect(screen.getByRole("combobox", { name: "Área" })).toHaveValue("Matemática");
  expect(screen.getByRole("combobox", { name: "Revisão" })).toHaveValue("pending");
  expect(screen.queryByRole("heading", { name: second.title, level: 3 })).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: outside.title, level: 3 })).not.toBeInTheDocument();
});
