import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  QUESTIONS,
  DAILY_MISSION,
  filterQuestions,
  gradeGuestQuestion,
  listQuestions,
  missionQuestions,
  relatedQuestions,
} from "@/lib/enem/catalog.server";
import { quotaDay, readQuotaIds, writeQuotaCookie } from "@/lib/enem/guest-quota";
import { QUESTIONS as source } from "@/lib/enem/catalog-source.server";
import { practiceDay } from "@/lib/enem/contracts";
import { missionForDay } from "@/lib/enem/mission";

it("publishes the 3133 official questions without Plus explanation content and preserves filters", () => {
  expect(QUESTIONS).toHaveLength(3133);
  expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(3133);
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
  ).toHaveLength(334);
  const sourceById = new Map(source.map((question) => [question.id, question]));
  for (const question of QUESTIONS) {
    const original = sourceById.get(question.id)!;
    expect(question).toEqual({
      ...original,
      explanation: [],
      hasExplanation: original.explanation.length > 0,
    });
  }
});

it("seeds every public question with exactly the verified source answer and explanation", () => {
  const rows = ["0012_enem_catalog", "0013_enem_archive_catalog"].flatMap((migration) => {
    const sql = readFileSync("drizzle/migrations/" + migration + ".sql", "utf8");
    return JSON.parse(sql.split("$enem_catalog$")[1]!);
  });
  expect(rows).toEqual(
    source.map((q) => ({ id: q.id, answer_index: q.answer, explanation: q.explanation })),
  );
});

it("serves list, mission and related questions without the answer key", () => {
  const listed = listQuestions({ query: "porcentagem", page: 1, limit: 20 });
  const mission = missionQuestions({ hasPlus: false, source: "browser", attempts: [] });
  const single = missionQuestions({
    questionId: "2024-regular-d2-cd7-140",
    hasPlus: false,
    source: "browser",
    attempts: [],
  });
  const related = relatedQuestions("2024-regular-d2-cd7-140");
  const payloads = [
    listed.items,
    mission.questions,
    single.questions,
    related.questions.map((item) => item.candidate),
  ];
  for (const items of payloads) {
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(Object.hasOwn(item, "answer")).toBe(false);
  }
});

it("grades a guest against the real answer and caps five distinct questions per Fortaleza day", () => {
  const now = new Date("2026-12-01T15:00:00Z");
  expect(quotaDay(new Date("2026-12-01T02:30:00Z"))).toBe("2026-11-30");
  expect(readQuotaIds(undefined, now)).toEqual([]);
  expect(readQuotaIds("not-a-cookie", now)).toEqual([]);
  expect(
    readQuotaIds(
      writeQuotaCookie(["a", "b", "c", "d", "e"], new Date("2026-11-30T15:00:00Z")),
      now,
    ),
  ).toEqual([]);

  let cookie: string | undefined;
  const sample = QUESTIONS.slice(0, 6);
  for (const question of sample.slice(0, 5)) {
    const graded = gradeGuestQuestion(question.id, question.answer, cookie, now);
    expect(graded).toMatchObject({
      questionId: question.id,
      isCorrect: true,
      correctAnswer: question.answer,
    });
    if ("cookie" in graded) cookie = graded.cookie;
  }
  expect(gradeGuestQuestion(sample[5]!.id, 0, cookie, now)).toMatchObject({ code: "daily_limit" });
  expect(gradeGuestQuestion(sample[0]!.id, sample[0]!.answer, cookie, now)).toMatchObject({
    isCorrect: true,
  });
  expect(
    gradeGuestQuestion(sample[5]!.id, 0, cookie, new Date("2026-12-02T15:00:00Z")),
  ).toMatchObject({
    questionId: sample[5]!.id,
    isCorrect: sample[5]!.answer === 0,
  });
  expect(gradeGuestQuestion("inexistente", 0, cookie, now)).toMatchObject({
    code: "unknown_question",
  });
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
    expect(missionForDay([], "account", false, now, QUESTIONS, DAILY_MISSION)).toEqual(
      DAILY_MISSION,
    );
    expect(missionForDay(attempts, "account", false, now, QUESTIONS, DAILY_MISSION)).toEqual(
      DAILY_MISSION,
    );
    const tomorrow = missionForDay(
      attempts,
      "account",
      false,
      new Date("2026-11-08T12:00:00Z"),
      QUESTIONS,
      DAILY_MISSION,
    );
    expect(tomorrow).toHaveLength(5);
    expect(tomorrow.every((q) => !attempts.some((a) => a.questionId === q.id))).toBe(true);
    expect(missionForDay(attempts, "account", true, now, QUESTIONS, DAILY_MISSION)).toEqual(
      DAILY_MISSION,
    );
  });
});
