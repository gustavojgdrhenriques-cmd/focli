import { describe, expect, it } from "vitest";
import type { Attempt } from "@/lib/enem/attempts";
import { QUESTIONS } from "@/lib/enem/catalog";
import { buildStudyProgress, mascotStudyMilestone } from "@/lib/enem/progress";

const mathQuestions = QUESTIONS.filter((question) => question.area === "Matemática");
const math = mathQuestions[0]!;
const secondMath = mathQuestions[1]!;
const unclassified = QUESTIONS.find((question) => question.subject === undefined)!;
const now = new Date("2026-11-11T02:30:00Z");

function attempt(questionId: string, correct: boolean, at: string): Attempt {
  return { questionId, correct, selected: 0, at };
}

describe("progresso do ENEM", () => {
  it("conta a primeira e a última resposta por questão mesmo com tentativas fora de ordem", () => {
    const result = buildStudyProgress(
      [
        attempt(math.id, true, "2026-11-10T15:00:00Z"),
        attempt(math.id, false, "2026-11-09T15:00:00Z"),
        attempt(secondMath.id, true, "2026-11-08T15:00:00Z"),
        attempt(secondMath.id, false, "2026-11-10T16:00:00Z"),
        attempt(unclassified.id, true, "2026-11-10T17:00:00Z"),
      ],
      "account",
      7,
      now,
    );

    expect(result.total).toEqual({
      answered: 3,
      firstCorrect: 2,
      latestCorrect: 2,
      recovered: 1,
      pending: 1,
    });
    expect(result.totalAttempts).toBe(5);
    expect(result.correctAttempts).toBe(3);
    expect(result.streak).toBe(3);
    expect(result.activity.at(-1)).toEqual({ day: "2026-11-10", attempts: 3 });
    expect(result.areas.find((row) => row.area === "Matemática")?.subjects[0]).toMatchObject({
      subject: "Matemática",
      answered: 2,
      firstCorrect: 1,
      latestCorrect: 1,
    });
    expect(result.areas.find((row) => row.area === unclassified.area)?.unclassified).toMatchObject({
      answered: 1,
      latestCorrect: 1,
    });
  });

  it("aplica o recorte no fuso da conta e mantém a cobertura do histórico", () => {
    const result = buildStudyProgress(
      [
        attempt(math.id, true, "2026-11-04T02:59:59Z"),
        attempt(secondMath.id, false, "2026-11-04T03:00:00Z"),
        attempt(unclassified.id, true, "2026-11-11T03:00:00Z"),
      ],
      "account",
      7,
      now,
    );

    expect(result.total.answered).toBe(1);
    expect(result.total.firstCorrect).toBe(0);
    expect(result.total.pending).toBe(1);
    expect(result.coverage).toEqual({ answered: 2, catalog: QUESTIONS.length });
    expect(result.activity[0]).toEqual({ day: "2026-11-04", attempts: 1 });
  });

  it("conta questões diferentes nos marcos do Volti", () => {
    const attempts = QUESTIONS.slice(0, 5).map((question) =>
      attempt(question.id, true, now.toISOString()),
    );
    attempts.push(attempts[0]!, attempt("questao-fora-do-catalogo", true, now.toISOString()));

    expect(mascotStudyMilestone(attempts)).toEqual({
      answered: 5,
      reached: 1,
      next: 25,
      total: 4,
    });
  });
});
