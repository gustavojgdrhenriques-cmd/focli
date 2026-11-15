import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MockExam } from "@/components/enem/MockExam";
import { PracticeProvider } from "@/components/enem/PracticeContext";
import { readAttempts } from "@/lib/enem/attempts";
import { AREAS, QUESTIONS_BY_ID } from "@/lib/enem/catalog";
import { MOCK_DIFFICULTY } from "@/lib/enem/mock-difficulty";
import {
  DEFAULT_MOCK_CONFIG,
  advanceMockExam,
  confirmMockAnswer,
  createMockExam,
  markMockHint,
  mockEligibleQuestions,
  mockExpired,
  mockPoolForLevel,
  mockQuota,
  mockResults,
  mockSessionKey,
  prepareMockAnswer,
  readMockExam,
  resumeMockExam,
  writeMockExam,
  type MockPractice,
} from "@/lib/enem/mock-exam";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

const now = new Date("2026-11-11T03:30:00.000Z");
const plus: MockPractice = { source: "account", hasPlus: true, attempts: [] };
const free: MockPractice = { source: "account", hasPlus: false, attempts: [] };
const options = { random: () => 0.5 };

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("seleção de simulados ENEM", () => {
  it("equilibra as quatro áreas, evita duplicatas e usa uma língua estrangeira", () => {
    const session = createMockExam({ ...DEFAULT_MOCK_CONFIG, count: 24 }, plus, now, options)!;
    const ids = session.slots.map(({ questionId }) => questionId);
    const questions = ids.map((id) => QUESTIONS_BY_ID.get(id)!);
    expect(new Set(ids).size).toBe(24);
    for (const area of AREAS)
      expect(questions.filter((question) => question.area === area)).toHaveLength(6);
    expect(questions.some((question) => question.subject === "Espanhol")).toBe(false);
    const eligibleSpanish = mockEligibleQuestions(
      {
        ...DEFAULT_MOCK_CONFIG,
        foreignLanguage: "Espanhol",
        areas: ["Linguagens"],
      },
      plus,
      now,
    );
    expect(eligibleSpanish.some((question) => question.subject === "Inglês")).toBe(false);
    expect(eligibleSpanish.some((question) => question.subject === "Espanhol")).toBe(true);
  });

  it("combina matérias selecionadas e aceita somente níveis com classificação editorial", () => {
    const config = {
      ...DEFAULT_MOCK_CONFIG,
      subjects: ["Matemática", "Física", "Sociologia"],
      difficulty: "dificil" as const,
      count: 3,
    };
    const session = createMockExam(config, plus, now, options)!;
    const questions = session.slots.map(({ questionId }) => QUESTIONS_BY_ID.get(questionId)!);
    expect(new Set(questions.map(({ subject }) => subject))).toEqual(new Set(config.subjects));
    expect(questions.every(({ id }) => MOCK_DIFFICULTY[id]?.level === "dificil")).toBe(true);
    expect(createMockExam({ ...config, count: 180 }, plus, now, options)).toBeNull();
    expect(createMockExam({ ...config, areas: ["Matemática"] }, plus, now, options)).toBeNull();
    const all = mockEligibleQuestions(DEFAULT_MOCK_CONFIG, plus, now);
    expect(mockPoolForLevel(all, "mista").some(({ id }) => !MOCK_DIFFICULTY[id])).toBe(true);
    for (const [id, rating] of Object.entries(MOCK_DIFFICULTY)) {
      expect(QUESTIONS_BY_ID.get(id)?.hasExplanation).toBe(true);
      expect(rating?.rationale.length).toBeGreaterThan(10);
    }
  });

  it("respeita o saldo de Fortaleza e exclui questões da conta respondidas em outros dias", () => {
    const [a, b, c] = createMockExam(DEFAULT_MOCK_CONFIG, plus, now, options)!.slots;
    const record = (questionId: string, at: string) => ({
      questionId,
      selected: 0,
      correct: false,
      at,
    });
    const practice = {
      ...free,
      attempts: [
        record(a!.questionId, "2026-11-11T02:59:59.000Z"),
        record(b!.questionId, "2026-11-11T03:05:00.000Z"),
        record(c!.questionId, "2026-11-11T03:06:00.000Z"),
      ],
    };
    expect(mockQuota(practice, now).remaining).toBe(3);
    expect(createMockExam(DEFAULT_MOCK_CONFIG, practice, now, options)).toBeNull();
    const session = createMockExam({ ...DEFAULT_MOCK_CONFIG, count: 3 }, practice, now, options)!;
    expect(
      session.slots.some(({ questionId }) =>
        practice.attempts.some((attempt) => attempt.questionId === questionId),
      ),
    ).toBe(false);
    expect(mockQuota({ ...practice, hasPlus: true }, now).remaining).toBe(180);
  });
});

describe("continuidade e resultados do simulado", () => {
  it("restaura ordem, alternativa pendente e UUID por conta, recuperando apenas a tentativa exata", () => {
    const original = createMockExam(DEFAULT_MOCK_CONFIG, plus, now, options)!;
    const first = original.slots[0]!;
    const prepared = prepareMockAnswer(original, 2, now.getTime());
    writeMockExam(window.localStorage, "user:a", prepared);
    expect(readMockExam(window.localStorage, "user:b")).toBeNull();
    const restored = readMockExam(window.localStorage, "user:a")!;
    expect(restored.slots).toEqual(prepared.slots);
    const attempt = {
      id: crypto.randomUUID(),
      questionId: first.questionId,
      selected: 2,
      correct: false,
      at: now.toISOString(),
    };
    expect(resumeMockExam(restored, [attempt], now.getTime()).cursor).toBe(0);
    const resumed = resumeMockExam(restored, [{ ...attempt, id: first.requestId }], now.getTime());
    expect(resumed.cursor).toBe(1);
    expect(resumed.slots[0]).toMatchObject({
      prepared: null,
      answer: { id: first.requestId, correct: false, answerIndex: null },
    });
    window.localStorage.setItem(
      mockSessionKey("user:a"),
      JSON.stringify({ ...restored, cursor: 99 }),
    );
    expect(readMockExam(window.localStorage, "user:a")).toBeNull();
  });

  it("mantém o prazo após recarregar e contabiliza só a resposta confirmada em andamento", () => {
    const session = createMockExam(
      { ...DEFAULT_MOCK_CONFIG, minutes: 1, hints: true },
      plus,
      now,
      options,
    )!;
    const slot = session.slots[0]!;
    const deadline = now.getTime() + 60_000;
    expect(mockExpired(session, deadline - 1)).toBe(false);
    expect(prepareMockAnswer(session, 0, deadline)).toBe(session);
    expect(mockResults(resumeMockExam(session, [], deadline))).toMatchObject({
      answered: 0,
      blank: 5,
    });
    expect(resumeMockExam(session, [], deadline).finishReason).toBe("tempo");
    const inFlight = prepareMockAnswer(markMockHint(session), 0, deadline - 1);
    const answer = {
      id: slot.requestId,
      questionId: slot.questionId,
      selected: 0,
      answerIndex: 1,
      correct: false,
      at: new Date(deadline + 25).toISOString(),
    };
    expect(confirmMockAnswer(inFlight, { ...answer, id: crypto.randomUUID() })).toBe(inFlight);
    const confirmed = confirmMockAnswer(inFlight, answer);
    const result = advanceMockExam(confirmed, deadline + 25);
    expect(result.finishReason).toBe("tempo");
    expect(mockResults(result)).toMatchObject({ answered: 1, wrong: 1, blank: 4, hints: 1 });
  });

  it("passa da configuração para a correção e o resumo com a mesma tentativa do progresso", async () => {
    const owner = "guest:simulado-teste";
    render(
      <PracticeProvider owner={owner} hasPlus={false}>
        <MockExam />
      </PracticeProvider>,
    );
    fireEvent.change(await screen.findByLabelText("Número de questões"), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByLabelText("Mostrar dicas de estratégia"));
    fireEvent.click(screen.getByRole("button", { name: /Começar simulado/ }));
    const session = readMockExam(window.localStorage, owner)!;
    const slot = session.slots[0]!;
    const question = QUESTIONS_BY_ID.get(slot.questionId)!;
    fireEvent.click(screen.getByRole("button", { name: /Ver dica de estratégia/ }));
    fireEvent.click(screen.getAllByRole("radio")[(question.answer + 1) % 5]!);
    fireEvent.click(screen.getByRole("button", { name: /Verificar resposta/ }));
    expect(screen.getByText("Sua resposta")).toBeInTheDocument();
    expect(screen.getByText("Gabarito")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    expect(screen.getByRole("heading", { name: "Simulado finalizado" })).toBeInTheDocument();
    expect(mockResults(readMockExam(window.localStorage, owner)!)).toMatchObject({
      answered: 1,
      wrong: 1,
      blank: 0,
      hints: 1,
    });
    expect(readAttempts(window.localStorage, owner)).toMatchObject([
      { id: slot.requestId, questionId: question.id, correct: false },
    ]);
  });
});
