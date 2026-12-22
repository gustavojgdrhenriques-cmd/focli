import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeProvider, type PracticeRemote } from "@/components/enem/PracticeContext";
import { Quiz } from "@/components/enem/Quiz";
import { writeAttempts, type Attempt } from "@/lib/enem/attempts";
import type { PublicQuestion } from "@/lib/enem/catalog";
import { QUESTIONS } from "@/lib/enem/catalog.server";
import { enemAnsweredKey } from "@/lib/enem-catalog.functions";
import { TestQuery } from "@/test/query-client";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search,
    className,
  }: {
    children: ReactNode;
    to: string;
    search?: Record<string, string>;
    className?: string;
  }) => (
    <a href={to + (search ? `?${new URLSearchParams(search)}` : "")} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({ state: { profile: {} } }),
}));

const owner = "guest:answered-key";
const sourceQuestion = QUESTIONS[0];
if (!sourceQuestion) throw new Error("Catálogo de teste vazio");
const { answer: _answer, ...question } = sourceQuestion;
const publicQuestion: PublicQuestion = question;

function attempt(): Attempt {
  return {
    questionId: publicQuestion.id,
    selected: 1,
    correct: false,
    at: "2026-11-08T15:00:00.000Z",
  };
}

function mount(remote: PracticeRemote | null) {
  return render(
    <TestQuery>
      <PracticeProvider owner={owner} hasPlus={false} remote={remote}>
        <Quiz question={publicQuestion} />
      </PracticeProvider>
    </TestQuery>,
  );
}

describe("enemAnsweredKey", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(enemAnsweredKey).mockClear();
  });
  afterEach(cleanup);

  it("não consulta o gabarito da conta para o visitante, mesmo com tentativa anterior", async () => {
    writeAttempts(window.localStorage, owner, [attempt()]);
    mount(null);

    expect(await screen.findByRole("heading", { name: publicQuestion.title })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Carregando questões relacionadas.")).not.toBeInTheDocument(),
    );
    expect(enemAnsweredKey).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Criar conta gratuita" })).toHaveAttribute(
      "href", "/cadastro?next=%2Fquestoes%3Fsessao%3Dmissao",
    );
    expect(screen.queryByRole("button", { name: /verificar resposta/i })).not.toBeInTheDocument();
    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
    expect(screen.queryByRole("region", { name: /gabarito da questão/i })).not.toBeInTheDocument();

  });

  it("consulta o gabarito salvo quando a conta já respondeu e a questão não traz answer", async () => {
    const remote: PracticeRemote = {
      ready: true,
      error: null,
      hasPlus: false,
      attempts: [attempt()],
      record: vi.fn(),
      reload: vi.fn(),
      solution: vi.fn(),
    };
    mount(remote);

    await waitFor(() => expect(enemAnsweredKey).toHaveBeenCalledTimes(1));
    expect(vi.mocked(enemAnsweredKey).mock.calls[0]?.[0]).toEqual({
      data: { questionId: publicQuestion.id },
    });
  });
});
