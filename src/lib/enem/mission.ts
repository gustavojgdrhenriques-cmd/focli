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

export function dailyMissionProgress(
  attempts: readonly Attempt[],
  source: "account" | "browser",
  hasPlus: boolean,
  now = new Date(),
  mission = missionForDay(attempts, source, hasPlus, now),
) {
  const day = practiceDay(now, source);
  const today = attempts.filter((attempt) => practiceDay(new Date(attempt.at), source) === day);
  const latest = new Map<string, Attempt>();
  for (const attempt of today) {
    const previous = latest.get(attempt.questionId);
    if (!previous || Date.parse(attempt.at) >= Date.parse(previous.at)) {
      latest.set(attempt.questionId, attempt);
    }
  }
  const answered = mission.flatMap((question) => {
    const attempt = latest.get(question.id);
    return attempt ? [attempt] : [];
  });
  let combo = 0;
  let bestCombo = 0;
  for (const attempt of [...answered].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    combo = attempt.correct ? combo + 1 : 0;
    bestCombo = Math.max(bestCombo, combo);
  }
  const completed = answered.length;
  const usedToday =
    source === "account" ? today.length : new Set(today.map((attempt) => attempt.questionId)).size;

  return {
    day,
    mission,
    answered,
    completed,
    combo,
    bestCombo,
    correct: answered.filter((attempt) => attempt.correct).length,
    next: mission.find((question) => !latest.has(question.id)),
    finished: mission.length > 0 && completed === mission.length,
    usedToday,
    limitReached: !hasPlus && usedToday >= 5,
  };
}
