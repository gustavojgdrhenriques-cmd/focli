import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { Quiz } from "@/components/enem/Quiz";
import { Bank, Notebook } from "@/components/enem/StudyPages";
import { readAttempts, writeAttempts } from "@/lib/enem/attempts";
import { DAILY_MISSION, QUESTIONS, QUESTIONS_BY_ID } from "@/lib/enem/catalog";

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
      expect(expected.length).toBeGreaterThan(20);
      expect(screen.getByText(new RegExp("^" + expected.length + " de "))).toBeInTheDocument();
      expect(
        screen
          .getAllByRole("heading", { level: 3 })
          .map((heading) => heading.textContent)
          .sort(),
      ).toEqual(
        expected
          .slice(0, 20)
          .map((item) => item.title)
          .sort(),
      );
      expect(screen.queryByRole("heading", { name: question.title })).not.toBeInTheDocument();
    }
  });
  it("paginar o banco e filtrar novamente volta para a primeira página", () => {
    render(practice(<Bank />));
    expect(screen.getByText(/^Página 1 de/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /próxima/i }));
    expect(screen.getByText(/^Página 2 de/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Digital" }));
    expect(screen.getByText(/^Página 1 de/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Média e reajuste salarial" })).toBeInTheDocument();
  });

  it("corrige um item de caderno oficial pela letra e permite rever o erro no Plus", () => {
    expect(DAILY_MISSION).toHaveLength(5);
    expect(new Set(QUESTIONS.map((item) => item.id)).size).toBe(QUESTIONS.length);
    expect(QUESTIONS_BY_ID.has("2024-regular-d2-cd7-129")).toBe(false);
    expect(QUESTIONS_BY_ID.get("2024-ppl-d1-cd2-4-en")?.answer).toBe(3);
    expect(QUESTIONS_BY_ID.get("2024-ppl-d1-cd2-4-es")?.answer).toBe(2);
    const official = QUESTIONS_BY_ID.get("2022-digital-d2-cd5-91");
    if (!official) throw new Error("Questão 91 ausente");
    expect(official.exam).toMatch(/2022_PV_digital_D2_CD5\.pdf#page=7$/);
    const { rerender } = render(practice(<Quiz question={official} />, true));
    expect(screen.getByRole("link", { name: /abrir prova oficial/i })).toHaveAttribute(
      "href",
      official.exam,
    );
    expect(screen.queryByRole("link", { name: /gabarito do inep/i })).not.toBeInTheDocument();
    selectAnswer("Alternativa A");
    fireEvent.click(screen.getByRole("button", { name: /verificar resposta/i }));
    expect(screen.getByRole("heading", { name: "Gabarito E" })).toBeInTheDocument();
    expect(
      screen.getByText(/resolução comentada desta questão ainda não está disponível/i),
    ).toBeInTheDocument();

    rerender(practice(<Notebook />, true));
    fireEvent.click(screen.getByRole("button", { name: "Ver gabarito" }));
    expect(screen.getByRole("region", { name: "Gabarito da questão" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Refazer" })).toHaveAttribute(
      "href",
      "/questoes?questao=2022-digital-d2-cd5-91&sessao=revisao",
    );
  });
  it("encontra resoluções novas por assunto e conserva as variantes de idioma", () => {
    const regular = QUESTIONS.filter((q) => q.year === 2024 && q.applications.includes("Regular"));
    expect(regular.filter((q) => q.day === 1)).toHaveLength(95);
    expect(regular.filter((q) => q.day === 2)).toHaveLength(89);
    expect(regular.every((q) => q.subject)).toBe(true);
    expect(new Set(regular.map((q) => q.subject))).toEqual(
      new Set([
        "Português",
        "Literatura",
        "Artes",
        "Educação Física",
        "Inglês",
        "Espanhol",
        "História",
        "Geografia",
        "Filosofia",
        "Sociologia",
        "Biologia",
        "Física",
        "Química",
        "Matemática",
      ]),
    );
    const commentedAreas = new Set(
      QUESTIONS.filter((q) => q.explanation.length > 0).map((q) => q.area),
    );
    expect(commentedAreas).toEqual(
      new Set(["Matemática", "Linguagens", "Ciências da Natureza", "Ciências Humanas"]),
    );
    const digital = QUESTIONS.filter((q) => q.year === 2022 && q.applications.includes("Digital"));
    expect(digital.filter((q) => q.day === 1)).toHaveLength(95);
    expect(
      digital
        .filter((q) => q.day === 1 && q.number === 1)
        .map((q) => q.subject)
        .sort(),
    ).toEqual(["Espanhol", "Inglês"]);
    expect(digital.filter((q) => q.day === 1 && q.number === 46)).toHaveLength(1);

    render(practice(<Bank />));
    fireEvent.click(screen.getByRole("checkbox", { name: "Com resolução comentada" }));
    expect(screen.getByText("45 de 642 questões")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar questão" }), {
      target: { value: "porcentagens sucessivas" },
    });
    expect(
      screen.getByRole("heading", { name: "Desconto sobre o preço normal" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 de 642 questões")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar questão" }), {
      target: { value: "efeito doppler" },
    });
    expect(
      screen.getByRole("heading", { name: "A sirene e o radar na aproximação" }),
    ).toBeInTheDocument();
  });
});
