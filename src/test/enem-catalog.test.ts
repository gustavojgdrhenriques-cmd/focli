import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  CATALOG_YEARS,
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
import { isStyleQuestion, origin, SUBJECTS } from "@/lib/enem/catalog";
import { STYLE_SUBJECT_QUOTAS, TOTAL_STYLE_QUESTIONS } from "@/lib/enem/style";
import { writeQuotaCookie } from "@/lib/enem/guest-quota";
import { QUESTIONS as source, STYLE_QUESTIONS } from "@/lib/enem/catalog-source.server";
import { practiceDay } from "@/lib/enem/contracts";
import { missionForDay } from "@/lib/enem/mission";

function parseBatchedValuesSql(
  sql: string,
): { id: string; answer_index: number; explanation: string[] }[] {
  const rows: { id: string; answer_index: number; explanation: string[] }[] = [];
  const tupleRe = /^\s*\('((?:''|[^'])*)',\s*(\d+),\s*'((?:''|[^'])*)'::jsonb\),?$/gm;
  let match: RegExpExecArray | null;
  while ((match = tupleRe.exec(sql)) !== null) {
    const id = match[1]!.replace(/''/g, "'");
    const answer_index = Number(match[2]);
    const explanation = JSON.parse(match[3]!.replace(/''/g, "'")) as string[];
    rows.push({ id, answer_index, explanation });
  }
  return rows;
}

it("publishes 3133 official + 140 curated ENEM-style questions without Plus explanation leaks and separates exam years", () => {
  expect(OFFICIAL_QUESTIONS).toHaveLength(3133);
  expect(STYLE_PUBLIC_QUESTIONS).toHaveLength(TOTAL_STYLE_QUESTIONS);
  expect(QUESTIONS).toHaveLength(3133 + TOTAL_STYLE_QUESTIONS);
  expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(3133 + TOTAL_STYLE_QUESTIONS);
  expect(QUESTIONS.every((q) => q.explanation.length === 0)).toBe(true);
  expect(CATALOG_YEARS).not.toContain(2026);
  expect(CATALOG_YEARS).not.toContain(0);
  expect(
    filterQuestions({
      query: "",
      area: "",
      subject: "",
      year: "",
      application: "",
      commented: true,
    }),
  ).toHaveLength(334 + TOTAL_STYLE_QUESTIONS);
  // Style questions never match any official Inep exam year filter.
  expect(
    filterQuestions({
      query: "",
      area: "",
      subject: "",
      year: "2024",
      application: "",
    }).some((q) => isStyleQuestion(q)),
  ).toBe(false);
  expect(
    filterQuestions({
      query: "",
      area: "",
      subject: "",
      year: "2026",
      application: "",
    }),
  ).toHaveLength(0);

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

it("enforces quality, balanced option lengths, clean Portuguese, and clear labels across all 140 style questions", () => {
  const counts: Record<string, number> = {};
  const perSubjectLongest: Record<string, number> = {};
  const answers = [0, 0, 0, 0, 0];
  const promptKeys = new Set<string>();
  const allSubjects = Object.values(SUBJECTS).flat();
  let strictlyLongest = 0;

  for (const question of STYLE_QUESTIONS) {
    expect(question.subject).toBeTruthy();
    expect(SUBJECTS[question.area]).toContain(question.subject);
    expect(question.year).toBe(0);
    expect(origin(question)).toMatch(/^Questão inédita estilo ENEM · [12]º dia$/);
    expect(question.prompt?.trim().length).toBeGreaterThan(20);
    expect(question.options).toHaveLength(5);
    expect(new Set(question.options).size).toBe(5);
    expect(question.answer).toBeGreaterThanOrEqual(0);
    expect(question.answer).toBeLessThanOrEqual(4);
    if (question.subject === "Inglês" || question.subject === "Espanhol") {
      expect(question.passage?.trim().length).toBeGreaterThan(80);
    }

    const combined = `${question.title}\n${question.passage ?? ""}\n${question.prompt}\n${question.options.join("\n")}\n${question.explanation.join("\n")}`;
    expect(combined).not.toMatch(/costuma ser confundido/i);
    expect(combined).not.toMatch(/sem confundi-lo/i);
    expect(combined).not.toMatch(/,\s*Considerando\b/);
    expect(question.explanation.some((line) => line.includes(";"))).toBe(false);

    const lengths = question.options.map((opt) => opt.length);
    const ansLen = lengths[question.answer]!;
    const maxOther = Math.max(...lengths.filter((_, idx) => idx !== question.answer));
    if (ansLen > maxOther) {
      strictlyLongest += 1;
      perSubjectLongest[question.subject!] = (perSubjectLongest[question.subject!] ?? 0) + 1;
    }

    counts[question.subject!] = (counts[question.subject!] ?? 0) + 1;
    answers[question.answer]! += 1;
    promptKeys.add(`${question.subject}||${question.passage ?? ""}||${question.prompt}`);
  }

  expect(Object.keys(counts).sort()).toEqual([...allSubjects].sort());
  expect(counts).toEqual(STYLE_SUBJECT_QUOTAS);
  expect(promptKeys.size).toBe(TOTAL_STYLE_QUESTIONS);
  expect(strictlyLongest / TOTAL_STYLE_QUESTIONS).toBeLessThanOrEqual(0.25);
  for (const subject of allSubjects) {
    expect(perSubjectLongest[subject] ?? 0).toBeLessThanOrEqual(3);
  }
  for (const total of answers) {
    expect(total).toBeGreaterThanOrEqual(22);
    expect(total).toBeLessThanOrEqual(34);
  }
});

it("seeds official and batched style migrations matching source answers/explanations with safe SQL headers", () => {
  const officialRows = ["0012_enem_catalog", "0013_enem_archive_catalog"].flatMap((migration) => {
    const sql = readFileSync("drizzle/migrations/" + migration + ".sql", "utf8");
    return JSON.parse(sql.split("$enem_catalog$")[1]!) as {
      id: string;
      answer_index: number;
      explanation: string[];
    }[];
  });
  const styleSql = readFileSync("drizzle/migrations/0019_enem_style_catalog.sql", "utf8");
  expect(styleSql).not.toContain("official ENEM catalog");
  expect(styleSql).not.toContain("$enem_catalog$");
  expect(styleSql).toContain("BEFORE deploying");
  const insertBatches = styleSql.match(/INSERT INTO enem_internal\.question_catalog/g) ?? [];
  expect(insertBatches.length).toBeGreaterThanOrEqual(7);
  const styleRows = parseBatchedValuesSql(styleSql);
  expect(styleRows).toHaveLength(TOTAL_STYLE_QUESTIONS);

  expect([...officialRows, ...styleRows]).toEqual(
    source.map((q) => ({ id: q.id, answer_index: q.answer, explanation: q.explanation })),
  );
});

it("serves list, mission (official only) and related questions without the answer key", () => {
  const listed = listQuestions({ query: "porcentagem", page: 1, limit: 20 });
  const mission = missionQuestions({ hasPlus: false, source: "browser", attempts: [] });
  expect(mission.questions).toHaveLength(5);
  expect(mission.questions.every((q) => !isStyleQuestion(q))).toBe(true);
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
  it("keeps today's mission stable and selects new Free official questions on the next day", () => {
    const now = new Date("2026-11-07T12:00:00Z");
    const attempts = DAILY_MISSION.map((q) => ({
      questionId: q.id,
      selected: 0,
      correct: q.answer === 0,
      at: now.toISOString(),
    }));
    expect(missionForDay([], "account", false, now, OFFICIAL_QUESTIONS, DAILY_MISSION)).toEqual(
      DAILY_MISSION,
    );
    expect(
      missionForDay(attempts, "account", false, now, OFFICIAL_QUESTIONS, DAILY_MISSION),
    ).toEqual(DAILY_MISSION);
    const tomorrow = missionForDay(
      attempts,
      "account",
      false,
      new Date("2026-11-08T12:00:00Z"),
      OFFICIAL_QUESTIONS,
      DAILY_MISSION,
    );
    expect(tomorrow).toHaveLength(5);
    expect(tomorrow.every((q) => !isStyleQuestion(q))).toBe(true);
    expect(tomorrow.every((q) => !attempts.some((a) => a.questionId === q.id))).toBe(true);
    expect(
      missionForDay(attempts, "account", true, now, OFFICIAL_QUESTIONS, DAILY_MISSION),
    ).toEqual(DAILY_MISSION);
  });
});
