import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/enem/catalog";
import { DAILY_MISSION, QUESTIONS } from "@/lib/enem/catalog.server";
import type { Attempt } from "@/lib/enem/attempts";
import { dailyMissionProgress as progressWithCatalog } from "@/lib/enem/mission";

function dailyMissionProgress(
  attempts: readonly Attempt[],
  source: "account" | "browser",
  hasPlus: boolean,
  now = new Date(),
) {
  return progressWithCatalog(attempts, source, hasPlus, now, QUESTIONS, DAILY_MISSION);
}

function attempt(question: Question, at: Date | string, correct = true): Attempt {
  return {
    questionId: question.id,
    selected: correct ? question.answer : (question.answer + 1) % 5,
    correct,
    at: typeof at === "string" ? at : at.toISOString(),
  };
}

const outside = QUESTIONS.filter(
  (question) => !DAILY_MISSION.some((missionQuestion) => missionQuestion.id === question.id),
);
const now = new Date("2026-11-08T18:00:00Z");

describe("daily mission progress", () => {
  it("resumes the first unanswered gap and excludes other questions and browser days", () => {
    const browserNow = new Date(2026, 10, 8, 12);
    const first = attempt(DAILY_MISSION[0]!, browserNow);
    const third = attempt(DAILY_MISSION[2]!, browserNow, false);
    const progress = dailyMissionProgress(
      [
        third,
        attempt(outside[0]!, browserNow),
        attempt(DAILY_MISSION[1]!, new Date(2026, 10, 7, 12)),
        attempt(DAILY_MISSION[3]!, new Date(2026, 10, 9, 12)),
        first,
      ],
      "browser",
      false,
      browserNow,
    );

    expect(progress).toMatchObject({
      day: "2026-11-08",
      mission: DAILY_MISSION,
      answered: [first, third],
      completed: 2,
      correct: 1,
      next: DAILY_MISSION[1],
      finished: false,
      usedToday: 3,
      limitReached: false,
    });
  });

  it("changes the account day at midnight Fortaleza and ignores past and future days", () => {
    const first = attempt(DAILY_MISSION[0]!, "2026-11-08T03:00:00Z");
    const previousDay = attempt(DAILY_MISSION[1]!, "2026-11-08T02:59:59Z");
    const nextDay = attempt(DAILY_MISSION[2]!, "2026-11-09T03:00:00Z");
    const attempts = [previousDay, nextDay, first];
    const before = dailyMissionProgress(
      attempts,
      "account",
      true,
      new Date("2026-11-09T02:59:59Z"),
    );
    const after = dailyMissionProgress(attempts, "account", true, new Date("2026-11-09T03:00:00Z"));

    expect(before).toMatchObject({
      day: "2026-11-08",
      answered: [first],
      completed: 1,
      next: DAILY_MISSION[1],
      usedToday: 1,
    });
    expect(after).toMatchObject({
      day: "2026-11-09",
      answered: [nextDay],
      completed: 1,
      next: DAILY_MISSION[0],
      usedToday: 1,
    });
  });

  it("deduplicates mission answers by timestamp with input order breaking ties without mutation", () => {
    const sameInstantLast = attempt(DAILY_MISSION[0]!, "2026-11-08T11:00:00-03:00");
    const latestSecond = attempt(DAILY_MISSION[1]!, "2026-11-08T13:00:00Z");
    const attempts = Object.freeze(
      [
        attempt(DAILY_MISSION[0]!, "2026-11-08T14:00:00Z", false),
        latestSecond,
        sameInstantLast,
        attempt(DAILY_MISSION[1]!, "2026-11-08T12:00:00Z", false),
        attempt(DAILY_MISSION[0]!, "2026-11-08T10:00:00Z", false),
      ].map((entry) => Object.freeze(entry)),
    );
    const progress = dailyMissionProgress(attempts, "account", true, now);

    expect(progress.answered).toEqual([sameInstantLast, latestSecond]);
    expect(progress).toMatchObject({
      completed: 2,
      correct: 2,
      next: DAILY_MISSION[2],
      usedToday: 5,
      limitReached: false,
    });
  });

  it("counts outside-mission quota as all account attempts or distinct browser questions", () => {
    const repeated = Array.from({ length: 5 }, () => attempt(outside[0]!, now));
    const account = dailyMissionProgress(repeated, "account", false, now);
    const browser = dailyMissionProgress(repeated, "browser", false, now);
    const browserDistinct = dailyMissionProgress(
      outside.slice(0, 5).map((question) => attempt(question, now)),
      "browser",
      false,
      now,
    );
    const plus = dailyMissionProgress(repeated, "account", true, now);

    expect(account).toMatchObject({
      completed: 0,
      next: DAILY_MISSION[0],
      usedToday: 5,
      limitReached: true,
    });
    expect(browser).toMatchObject({ completed: 0, usedToday: 1, limitReached: false });
    expect(browserDistinct).toMatchObject({ completed: 0, usedToday: 5, limitReached: true });
    expect(plus).toMatchObject({
      completed: 0,
      next: DAILY_MISSION[0],
      usedToday: 5,
      limitReached: false,
    });
  });

  it("finishes a fully answered mission and summarizes its current answers", () => {
    const answers = DAILY_MISSION.map((question, index) => attempt(question, now, index % 2 === 0));
    const progress = dailyMissionProgress(answers, "account", false, now);

    expect(progress).toMatchObject({
      mission: DAILY_MISSION,
      answered: answers,
      completed: 5,
      correct: 3,
      next: undefined,
      finished: true,
      usedToday: 5,
      limitReached: true,
    });
  });

  it("leaves an exhausted Free catalog empty without treating it as a finished mission", () => {
    const history = QUESTIONS.map((question) => attempt(question, "2026-11-07T18:00:00Z"));
    const progress = dailyMissionProgress(history, "account", false, now);

    expect(progress).toMatchObject({
      mission: [],
      answered: [],
      completed: 0,
      correct: 0,
      next: undefined,
      finished: false,
      usedToday: 0,
      limitReached: false,
    });
  });
});
