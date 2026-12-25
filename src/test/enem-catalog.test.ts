import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  QUESTIONS,
  DAILY_MISSION,
  OFFICIAL_QUESTIONS,
  STYLE_PUBLIC_QUESTIONS,
  filterQuestions,
  gradeGuestQuestion,
  listQuestions,
  missionQuestions,
  relatedQuestions,
} from "@/lib/enem/catalog.server";
import { SUBJECTS } from "@/lib/enem/catalog";
import { STYLE_SUBJECT_QUOTAS } from "@/lib/enem/style";
import { writeQuotaCookie } from "@/lib/enem/guest-quota";
import { QUESTIONS as source } from "@/lib/enem/catalog-source.server";
import { practiceDay } from "@/lib/enem/contracts";
import { missionForDay } from "@/lib/enem/mission";

it("publishes the 3133 official + 10000 ENEM-style questions without Plus explanation content and preserves filters", () => {
  expect(OFFICIAL_QUESTIONS).toHaveLength(3133);
  expect(STYLE_PUBLIC_QUESTIONS).toHaveLength(10_000);
  expect(QUESTIONS).toHaveLength(13_133);
  expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(13_133);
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
  ).toHaveLength(10_334);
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

it("divides the 10000 ENEM-style questions across all 14 subjects with valid options, balanced answers and passages", () => {
  const counts: Record<string, number> = {};
  const answers = [0, 0, 0, 0, 0];
  const promptKeys = new Set<string>();
  const allSubjects = Object.values(SUBJECTS).flat();

  for (const question of STYLE_PUBLIC_QUESTIONS) {
    expect(question.subject).toBeTruthy();
    expect(SUBJECTS[question.area]).toContain(question.subject);
    expect(question.prompt?.trim().length).toBeGreaterThan(20);
    expect(question.options).toHaveLength(5);
    expect(new Set(question.options).size).toBe(5);
    expect(question.answer).toBeGreaterThanOrEqual(0);
    expect(question.answer).toBeLessThanOrEqual(4);
    if (question.subject === "Inglês" || question.subject === "Espanhol") {
      expect(question.passage?.trim().length).toBeGreaterThan(40);
    }
    counts[question.subject!] = (counts[question.subject!] ?? 0) + 1;
    answers[question.answer]! += 1;
    promptKeys.add(`${question.subject}||${question.passage ?? ""}||${question.prompt}`);
  }

  expect(Object.keys(counts).sort()).toEqual([...allSubjects].sort());
  expect(counts).toEqual(STYLE_SUBJECT_QUOTAS);
  expect(promptKeys.size).toBe(10_000);
  for (const total of answers) {
    expect(total).toBeGreaterThan(1700);
    expect(total).toBeLessThan(2300);
  }
});

it("seeds every public question with exactly the verified source answer and explanation", () => {
  const rows = [
    "0012_enem_catalog",
    "0013_enem_archive_catalog",
    "0019_enem_style_catalog",
  ].flatMap((migration) => {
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

it("never corrects a guest question, including forged, missing or reset quota cookies", () => {
  const now = new Date("2026-12-22T15:00:00Z");
  for (const question of QUESTIONS.slice(0, 6)) {
    for (const cookie of [undefined, "invalid", writeQuotaCookie([question.id], now)]) {
      const result = gradeGuestQuestion(question.id, question.answer, cookie, now);
      expect(result).toMatchObject({ code: "auth_required" });
      expect(result).not.toHaveProperty("correctAnswer");
      expect(result).not.toHaveProperty("isCorrect");
      expect(result).not.toHaveProperty("cookie");
    }
  }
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
