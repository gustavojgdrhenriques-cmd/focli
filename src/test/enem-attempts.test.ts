import { describe, expect, it } from "vitest";
import {
  keyFor,
  practiceStreak,
  readAttempts,
  summarizeErrors,
  writeAttempts,
  type Attempt,
} from "@/lib/enem/attempts";

function storageFixture() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

function attempt(questionId: string, correct: boolean, day: number, hour = 12): Attempt {
  return {
    questionId,
    selected: correct ? 1 : 0,
    correct,
    at: new Date(2026, 10, day, hour).toISOString(),
  };
}

describe("registro de tentativas ENEM", () => {
  it("isola tentativas entre visitante e contas no mesmo navegador", () => {
    const storage = storageFixture();
    const guest = attempt("matematica", false, 2);
    const account = attempt("historia", true, 3);
    writeAttempts(storage, "guest", [guest]);
    writeAttempts(storage, "user:ana", [account]);

    expect(readAttempts(storage, "guest")).toEqual([guest]);
    expect(readAttempts(storage, "user:ana")).toEqual([account]);
    expect(readAttempts(storage, "user:bia")).toEqual([]);
  });

  it("ignora JSON ou dados incompatíveis e sinaliza falha ao salvar", () => {
    const storage = storageFixture();
    storage.setItem(keyFor("guest"), "{");
    expect(readAttempts(storage, "guest")).toEqual([]);
    storage.setItem(keyFor("guest"), JSON.stringify([{ ...attempt("x", false, 2), selected: 5 }]));
    expect(readAttempts(storage, "guest")).toEqual([]);
    expect(() =>
      writeAttempts(
        {
          setItem: () => {
            throw new Error("Sem espaço");
          },
        },
        "guest",
        [attempt("x", false, 2)],
      ),
    ).toThrow("Sem espaço");
  });

  it("mantém o primeiro erro e a contagem após um acerto na revisão", () => {
    const firstError = attempt("matematica", false, 2);
    const nextError = attempt("matematica", false, 3);
    const lastAttempt = attempt("matematica", true, 5);
    const otherError = attempt("fisica", false, 4);
    const firstTryCorrect = attempt("historia", true, 6);

    expect(
      summarizeErrors([lastAttempt, nextError, firstTryCorrect, firstError, otherError]),
    ).toEqual([
      { questionId: "matematica", firstError, lastAttempt, wrongCount: 2 },
      { questionId: "fisica", firstError: otherError, lastAttempt: otherError, wrongCount: 1 },
    ]);
  });

  it("conta dias locais distintos e mantém a sequência até o próximo dia", () => {
    const attempts = [
      attempt("q1", false, 1),
      attempt("q2", true, 3, 8),
      attempt("q3", false, 3, 20),
      attempt("q4", true, 4),
    ];

    expect(practiceStreak(attempts, new Date(2026, 10, 4))).toBe(2);
    expect(practiceStreak(attempts, new Date(2026, 10, 5))).toBe(2);
    expect(practiceStreak(attempts, new Date(2026, 10, 6))).toBe(0);
  });
});
