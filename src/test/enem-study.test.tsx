import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { Quiz } from "@/components/enem/Quiz";
import { Bank, Notebook } from "@/components/enem/StudyPages";
import { readAttempts, writeAttempts } from "@/lib/enem/attempts";
import { QUESTIONS } from "@/lib/enem/catalog";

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

const question = QUESTIONS.find((item) => item.id === "2024-regular-d2-cd7-140");
if (!question) throw new Error("Questão de porcentagem ausente");

const owner = "user:aluna-sintetica";
const wrong = 0;

function practice(children: ReactNode, hasPlus = false) {
  return (
    <PracticeProvider owner={owner} hasPlus={hasPlus}>
      {children}
    </PracticeProvider>
  );
}

function selectAnswer(option: string) {
  const radio = screen.getByRole("radio", { name: new RegExp(option, "i") });
  fireEvent.click(radio);
}

describe("prática do ENEM", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(cleanup);

  it("só revela o gabarito e grava a tentativa após verificar a resposta", async () => {
    render(practice(<Quiz question={question} />));

    const submit = await screen.findByRole("button", { name: /verificar resposta/i });
    expect(submit).toBeDisabled();
    expect(
      screen.queryByRole("region", { name: /explicação da questão/i }),
    ).not.toBeInTheDocument();

    selectAnswer(question.options[wrong]);
    fireEvent.click(submit);

    const explanation = screen.getByRole("region", { name: /explicação da questão/i });
    expect(within(explanation).getByText("Resposta incorreta")).toBeInTheDocument();
    expect(within(explanation).getByRole("heading", { name: /gabarito b/i })).toBeInTheDocument();
    expect(within(explanation).getByRole("link", { name: /abrir prova oficial/i })).toHaveAttribute(
      "href",
      question.exam,
    );
    expect(readAttempts(window.localStorage, owner)).toMatchObject([
      { questionId: question.id, selected: wrong, correct: false },
    ]);
  });

  it("não revela o Caderno nem permite abrir uma revisão diretamente no plano gratuito", async () => {
    writeAttempts(window.localStorage, owner, [
      { questionId: question.id, selected: wrong, correct: false, at: new Date().toISOString() },
    ]);
    const { rerender } = render(practice(<Notebook />));

    expect(await screen.findByText("EXCLUSIVO FOCLI PLUS")).toBeInTheDocument();
    expect(screen.queryByText(question.title)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Refazer" })).not.toBeInTheDocument();

    rerender(practice(<Quiz question={question} retry />));

    expect(screen.getByText("EXCLUSIVO FOCLI PLUS")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /verificar nova tentativa/i }),
    ).not.toBeInTheDocument();
  });

  it("preserva a questão no histórico Plus depois de consultar a explicação e refazer certo", async () => {
    const { rerender } = render(practice(<Quiz question={question} />, true));
    const submit = await screen.findByRole("button", { name: /verificar resposta/i });
    selectAnswer(question.options[wrong]);
    fireEvent.click(submit);

    rerender(practice(<Notebook />, true));
    let row = screen.getByRole("listitem");
    expect(within(row).getByText("Para revisar")).toBeInTheDocument();
    const explain = within(row).getByRole("button", { name: "Ver explicação" });
    expect(explain).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(explain);
    expect(within(row).getByRole("region", { name: /explicação da questão/i })).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Refazer" })).toHaveAttribute(
      "href",
      `/questoes?questao=${question.id}&sessao=revisao`,
    );

    rerender(practice(<Quiz question={question} retry />, true));
    expect(
      screen.getAllByRole("radio").every((radio) => !(radio as HTMLInputElement).checked),
    ).toBe(true);
    expect(
      screen.queryByRole("region", { name: /explicação da questão/i }),
    ).not.toBeInTheDocument();
    selectAnswer(question.options[question.answer]);
    fireEvent.click(screen.getByRole("button", { name: /verificar nova tentativa/i }));
    expect(screen.getByText("Você acertou!")).toBeInTheDocument();

    rerender(practice(<Notebook />, true));
    row = screen.getByRole("listitem");
    expect(within(row).getByRole("heading", { name: question.title })).toBeInTheDocument();
    expect(within(row).getByText("Acertada ao refazer")).toBeInTheDocument();
    expect(within(row).getByText(/· 1 erro$/)).toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner).map((attempt) => attempt.correct)).toEqual([
      false,
      true,
    ]);
  });

  it("filtra o banco por aplicação e mantém itens oficiais compartilhados entre PPL e reaplicação", () => {
    render(practice(<Bank />));

    for (const application of ["Digital", "PPL", "2ª aplicação"] as const) {
      const filter = screen.getByRole("button", { name: application });
      fireEvent.click(filter);
      expect(filter).toHaveAttribute("aria-pressed", "true");
      const expected = QUESTIONS.filter((item) => item.applications.includes(application));
      expect(expected.length).toBeGreaterThan(0);
      expect(
        screen
          .getAllByRole("heading", { level: 3 })
          .map((heading) => heading.textContent)
          .sort(),
      ).toEqual(expected.map((item) => item.title).sort());
      expect(screen.queryByRole("heading", { name: question.title })).not.toBeInTheDocument();
    }
  });
});
