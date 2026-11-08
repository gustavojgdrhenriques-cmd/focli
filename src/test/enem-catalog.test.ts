import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { QUESTIONS, DAILY_MISSION, filterQuestions } from "@/lib/enem/catalog";
import { QUESTIONS as source } from "@/lib/enem/catalog-source.server";
import { practiceDay } from "@/lib/enem/contracts";
import { missionForDay } from "@/lib/enem/mission";

it("publishes the 642 official questions without Plus explanation content and preserves filters", () => {
  expect(QUESTIONS).toHaveLength(642);
  expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(642);
  expect(QUESTIONS.every((q) => q.explanation.length === 0)).toBe(true);
  expect(
    filterQuestions({
      query: "",
      area: "",
      subject: "",
      year: "",
      application: "",
      commented: true,
    }),
  ).toHaveLength(45);
  for (const question of QUESTIONS) {
    const original = source.find((q) => q.id === question.id)!;
    expect(question).toEqual({
      ...original,
      explanation: [],
      hasExplanation: original.explanation.length > 0,
    });
  }
});

it("seeds every public question with exactly the verified source answer and explanation", () => {
  const sql = readFileSync("drizzle/migrations/0012_enem_catalog.sql", "utf8");
  const rows = JSON.parse(sql.split("$enem_catalog$")[1]!);
  expect(rows).toEqual(
    source.map((q) => ({ id: q.id, answer_index: q.answer, explanation: q.explanation })),
  );
});

describe("account calendar and daily mission", () => {
  it("resets the account day at midnight Fortaleza independently of browser timezone", () => {
    expect(practiceDay(new Date("2026-11-07T02:59:59Z"), "account")).toBe("2026-11-06");
    expect(practiceDay(new Date("2026-11-07T03:00:00Z"), "account")).toBe("2026-11-07");
  });
  it("keeps today's mission stable and selects new Free questions on the next day", () => {
    const now = new Date("2026-11-07T12:00:00Z");
    const attempts = DAILY_MISSION.map((q) => ({
      questionId: q.id,
      selected: 0,
      correct: q.answer === 0,
      at: now.toISOString(),
    }));
    expect(missionForDay([], "account", false, now)).toEqual(DAILY_MISSION);
    expect(missionForDay(attempts, "account", false, now)).toEqual(DAILY_MISSION);
    const tomorrow = missionForDay(attempts, "account", false, new Date("2026-11-08T12:00:00Z"));
    expect(tomorrow).toHaveLength(5);
    expect(tomorrow.every((q) => !attempts.some((a) => a.questionId === q.id))).toBe(true);
    expect(missionForDay(attempts, "account", true, now)).toEqual(DAILY_MISSION);
  });
});
