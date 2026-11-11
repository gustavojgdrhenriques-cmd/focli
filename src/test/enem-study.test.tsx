import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PracticeProvider,
  type PracticeCorrection,
  type PracticeRemote,
} from "@/components/enem/PracticeContext";
import { Quiz } from "@/components/enem/Quiz";
import { Bank, Notebook } from "@/components/enem/StudyPages";
import { readAttempts, writeAttempts } from "@/lib/enem/attempts";
import { createBankView } from "@/lib/enem/bank-view";
import {
  DAILY_MISSION,
  QUESTIONS,
  QUESTIONS_BY_ID,
  hasReviewedExplanation,
} from "@/lib/enem/catalog";
import { PendingAttemptConflict } from "@/lib/enem/contracts";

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

function BankHarness() {
  const [view, setView] = useState(() => createBankView());
  return <Bank view={view} onViewChange={setView} />;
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

    const explanation = screen.getByRole("region", { name: /gabarito da questão/i });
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

  it.each([
    ["2022-digital-d1-cd1-en-1-en", "en"],
    ["2022-digital-d1-cd1-es-1-es", "es"],
  ])("marca a língua do texto adaptado na questão %s", (id, language) => {
    const question = QUESTIONS_BY_ID.get(id);
    if (!question?.passage || !question.prompt) throw new Error("Questão adaptada ausente");
    render(practice(<Quiz question={question} />));

    expect(screen.getByText(question.passage)).toHaveAttribute("lang", language);
    expect(screen.getByText(question.prompt)).not.toHaveAttribute("lang");
    expect(screen.getAllByRole("radio")).toHaveLength(5);
  });

  it("não revela o Caderno nem permite abrir uma revisão diretamente no plano gratuito", async () => {
    writeAttempts(window.localStorage, owner, [
      { questionId: question.id, selected: wrong, correct: false, at: new Date().toISOString() },
    ]);
    const { rerender } = render(practice(<Notebook />));

    expect(await screen.findByText("EXCLUSIVO FOCLI PLUS")).toBeInTheDocument();
    expect(screen.queryByText(question.title)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Refazer" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Estudar esta matéria" })).not.toBeInTheDocument();

    rerender(practice(<Quiz question={question} retry />));

    expect(screen.getByText("EXCLUSIVO FOCLI PLUS")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /verificar nova tentativa/i }),
    ).not.toBeInTheDocument();
  });

  it("sugere materiais para erros pendentes repetidos e ignora questões já acertadas", async () => {
    const second = QUESTIONS_BY_ID.get("2022-digital-d2-cd5-136")!;
    const fixed = QUESTIONS_BY_ID.get("2024-regular-d2-cd7-136")!;
    writeAttempts(window.localStorage, owner, [
      { questionId: question.id, selected: wrong, correct: false, at: "2026-11-08T15:00:00Z" },
      {
        questionId: second.id,
        selected: (second.answer + 1) % 5,
        correct: false,
        at: "2026-11-08T15:01:00Z",
      },
      {
        questionId: fixed.id,
        selected: (fixed.answer + 1) % 5,
        correct: false,
        at: "2026-11-08T15:02:00Z",
      },
      { questionId: fixed.id, selected: fixed.answer, correct: true, at: "2026-11-08T15:03:00Z" },
    ]);
    render(practice(<Notebook />, true));
    const suggestion = await screen.findByRole("complementary", { name: "Sugestão de estudo" });
    expect(
      within(suggestion).getByRole("heading", { name: "Revise Matemática" }),
    ).toBeInTheDocument();
    expect(within(suggestion).getByText(/2 questões dessa matéria/)).toBeInTheDocument();
    const library = within(suggestion).getByRole("link", { name: "Abrir materiais" });
    const studyUrl = new URL(library.getAttribute("href")!, "https://focli.com.br");
    expect(studyUrl.searchParams.get("materia")).toBe("Matemática");

    fireEvent.change(screen.getByRole("combobox", { name: "Revisão" }), {
      target: { value: "corrected" },
    });
    expect(
      screen.queryByRole("complementary", { name: "Sugestão de estudo" }),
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
    expect(within(row).getByRole("region", { name: /gabarito da questão/i })).toBeInTheDocument();
    const material = within(row).getByRole("link", { name: "Estudar esta matéria" });
    const studyUrl = new URL(material.getAttribute("href")!, "https://focli.com.br");
    expect(studyUrl.pathname).toBe("/materiais");
    expect(studyUrl.searchParams.get("area")).toBe("Matemática");
    expect(studyUrl.searchParams.get("materia")).toBe("Matemática");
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
    render(practice(<BankHarness />));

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
    render(practice(<BankHarness />));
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
    const commentedAreas = new Set(QUESTIONS.filter((q) => q.hasExplanation).map((q) => q.area));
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

    render(practice(<BankHarness />));
    fireEvent.click(screen.getByRole("checkbox", { name: "Com resolução comentada" }));
    const reviewed = QUESTIONS.filter(hasReviewedExplanation);
    expect(reviewed.length).toBeGreaterThan(45);
    expect(
      screen.getByText(`${reviewed.length} de ${QUESTIONS.length} questões`),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar questão" }), {
      target: { value: "porcentagens sucessivas" },
    });
    expect(
      screen.getByRole("heading", { name: "Desconto sobre o preço normal" }),
    ).toBeInTheDocument();
    expect(screen.getByText(`1 de ${QUESTIONS.length} questões`)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar questão" }), {
      target: { value: "efeito doppler" },
    });
    expect(
      screen.getByRole("heading", { name: "A sirene e o radar na aproximação" }),
    ).toBeInTheDocument();
  });

  it("aguarda a confirmação da conta e repete a mesma resposta após falha sem duplicar o envio", async () => {
    let resolve: (value: PracticeCorrection) => void = () => {};
    let reject: (cause: Error) => void = () => {};
    const record = vi.fn<PracticeRemote["record"]>().mockImplementation(
      () =>
        new Promise((yes, no) => {
          resolve = yes;
          reject = no;
        }),
    );
    const remote: PracticeRemote = {
      ready: true,
      error: null,
      attempts: [],
      hasPlus: true,
      record,
      reload: vi.fn(),
      solution: vi.fn<PracticeRemote["solution"]>(),
    };
    render(
      <PracticeProvider owner={owner} hasPlus remote={remote}>
        <Quiz question={question} />
      </PracticeProvider>,
    );
    selectAnswer(question.options[wrong]);
    fireEvent.click(screen.getByRole("button", { name: /verificar resposta/i }));
    expect(screen.getByRole("button", { name: "Salvando resposta…" })).toBeDisabled();
    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
    expect(
      screen.queryByRole("region", { name: /gabarito|explicação da questão/i }),
    ).not.toBeInTheDocument();
    await act(async () => reject(new Error("A conexão caiu. Tente salvar novamente.")));
    expect(screen.getByRole("alert")).toHaveTextContent("A conexão caiu");
    expect(
      screen.queryByRole("region", { name: /gabarito|explicação da questão/i }),
    ).not.toBeInTheDocument();
    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Tentar salvar novamente" }));
    expect(record).toHaveBeenCalledTimes(2);
    expect(record.mock.calls[1]).toEqual(record.mock.calls[0]);
    expect(record.mock.calls[0]?.[1]).toMatch(/^[0-9a-f-]{36}$/);
    await act(async () =>
      resolve({ answerIndex: 4, explanation: ["Correção confirmada pelo banco."], correct: false }),
    );
    expect(screen.getByRole("heading", { name: /^Gabarito E/ })).toBeInTheDocument();
    expect(screen.getByText("Correção confirmada pelo banco.")).toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner)).toEqual([]);
  });

  it("mantém a resposta anterior da conta Free e reserva a explicação para o Plus", () => {
    const record = vi.fn<PracticeRemote["record"]>();
    const remote: PracticeRemote = {
      ready: true,
      error: null,
      hasPlus: false,
      attempts: [
        { questionId: question.id, selected: wrong, correct: false, at: "2024-01-01T12:00:00Z" },
      ],
      record,
      reload: vi.fn(),
      solution: vi.fn<PracticeRemote["solution"]>(),
    };
    render(
      <PracticeProvider owner={owner} hasPlus={false} remote={remote}>
        <Quiz question={question} />
      </PracticeProvider>,
    );
    expect(screen.getByRole("heading", { name: /gabarito b/i })).toBeInTheDocument();
    expect(
      screen.getByText(/Consulte explicações e refaça questões com o Focli Plus/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: /explicação da questão/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /verificar resposta/i })).not.toBeInTheDocument();
    expect(record).not.toHaveBeenCalled();
  });

  it("mostra a falha de carregamento em vez de apresentar o histórico como vazio", () => {
    const reload = vi.fn();
    const remote: PracticeRemote = {
      ready: false,
      error: "Não foi possível carregar seu histórico.",
      hasPlus: true,
      attempts: [],
      record: vi.fn<PracticeRemote["record"]>(),
      reload,
      solution: vi.fn<PracticeRemote["solution"]>(),
    };
    render(
      <PracticeProvider owner={owner} hasPlus remote={remote}>
        <Notebook />
      </PracticeProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar seu histórico");
    expect(screen.queryByText(/Nenhuma questão errada por enquanto/)).not.toBeInTheDocument();
    expect(reload).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Tentar carregar novamente" }));
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("conta todas as tentativas do dia da conta Free mesmo após o fim do Plus", () => {
    const other = QUESTIONS.find((item) => item.id !== question.id)!;
    const remote: PracticeRemote = {
      ready: true,
      error: null,
      hasPlus: false,
      attempts: Array.from({ length: 5 }, () => ({
        questionId: other.id,
        selected: 0,
        correct: false,
        at: new Date().toISOString(),
      })),
      record: vi.fn<PracticeRemote["record"]>(),
      reload: vi.fn(),
      solution: vi.fn<PracticeRemote["solution"]>(),
    };
    render(
      <PracticeProvider owner={owner} hasPlus={false} remote={remote}>
        <Quiz question={question} />
      </PracticeProvider>,
    );
    expect(screen.getByRole("heading", { name: "Limite de hoje atingido" })).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  it("carrega a explicação Plus no servidor e permite tentar outra vez após falha", async () => {
    let resolve: (value: {
      answerIndex: number;
      explanation: readonly string[];
    }) => void = () => {};
    let reject: (cause: Error) => void = () => {};
    const solution = vi.fn<PracticeRemote["solution"]>().mockImplementation(
      () =>
        new Promise((yes, no) => {
          resolve = yes;
          reject = no;
        }),
    );
    const record = vi.fn<PracticeRemote["record"]>();
    const remote: PracticeRemote = {
      ready: true,
      error: null,
      hasPlus: true,
      attempts: [
        { questionId: question.id, selected: wrong, correct: false, at: new Date().toISOString() },
      ],
      record,
      solution,
      reload: vi.fn(),
    };
    render(
      <PracticeProvider owner={owner} hasPlus remote={remote}>
        <Notebook />
      </PracticeProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ver explicação" }));
    expect(screen.getByRole("status")).toHaveTextContent("Carregando explicação");
    expect(
      screen.queryByRole("region", { name: /explicação da questão/i }),
    ).not.toBeInTheDocument();
    await act(async () => reject(new Error("Falha sintética")));
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a explicação");
    expect(
      screen.queryByRole("region", { name: /gabarito|explicação da questão/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar carregar explicação novamente" }));
    await act(async () =>
      resolve({
        answerIndex: question.answer,
        explanation: ["Explicação disponível na conta Plus."],
      }),
    );
    expect(screen.getByRole("region", { name: /explicação da questão/i })).toHaveTextContent(
      "Explicação disponível na conta Plus.",
    );
    expect(solution.mock.calls).toEqual([[question.id], [question.id]]);
    expect(record).not.toHaveBeenCalled();
  });

  it("recupera a alternativa pendente após reabrir a questão e confirma a mesma resposta", async () => {
    const record = vi
      .fn<PracticeRemote["record"]>()
      .mockRejectedValueOnce(new PendingAttemptConflict(1))
      .mockResolvedValue({ answerIndex: 1, explanation: [], correct: true });
    const remote: PracticeRemote = {
      ready: true,
      error: null,
      hasPlus: true,
      attempts: [],
      record,
      reload: vi.fn(),
      solution: vi.fn<PracticeRemote["solution"]>(),
    };
    render(
      <PracticeProvider owner={owner} hasPlus remote={remote}>
        <Quiz question={question} />
      </PracticeProvider>,
    );
    selectAnswer(question.options[0]);
    fireEvent.click(screen.getByRole("button", { name: /verificar resposta/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Confirme a alternativa B");
    expect(screen.getByRole("radio", { name: new RegExp(question.options[1], "i") })).toBeChecked();
    expect(
      screen.getByRole("radio", { name: new RegExp(question.options[0], "i") }),
    ).not.toBeChecked();
    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
    expect(
      screen.queryByRole("region", { name: /gabarito|explicação da questão/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar salvar novamente" }));
    expect(await screen.findByText("Você acertou!")).toBeInTheDocument();
    expect(record).toHaveBeenCalledTimes(2);
    expect(record.mock.calls[0]?.[0]).toMatchObject({ questionId: question.id, selected: 0 });
    expect(record.mock.calls[1]?.[0]).toMatchObject({
      questionId: question.id,
      selected: 1,
      correct: true,
      at: record.mock.calls[0]?.[0].at,
    });
    expect(record.mock.calls[1]?.[1]).toBe(record.mock.calls[0]?.[1]);
  });
});
