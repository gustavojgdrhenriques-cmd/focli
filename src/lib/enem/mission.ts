import { DAILY_MISSION, QUESTIONS } from "./catalog";
import type { Attempt } from "./attempts";
import { practiceDay } from "./contracts";

// Keep today's mission stable as answers arrive; tomorrow skip Free questions
// answered on earlier days, since another attempt requires Plus.
export function missionForDay(
  attempts: readonly Attempt[],
  source: "account" | "browser",
  hasPlus: boolean,
  now = new Date(),
) {
  if (source === "browser" || hasPlus) return DAILY_MISSION;
  const today = practiceDay(now, source);
  const previous = new Set(
    attempts
      .filter((attempt) => practiceDay(new Date(attempt.at), source) < today)
      .map((attempt) => attempt.questionId),
  );
  const curated = new Set(DAILY_MISSION.map((question) => question.id));
  return [...DAILY_MISSION, ...QUESTIONS.filter((question) => !curated.has(question.id))]
    .filter((question) => !previous.has(question.id))
    .slice(0, 5);
}
