import type { Attempt } from "./attempts";
import { practiceDay } from "./contracts";

type MissionQuestion = { id: string };

// Keep today's mission stable as answers arrive; tomorrow skip Free questions
// answered on earlier days, since another attempt requires Plus.
export function missionForDay<T extends MissionQuestion>(
  attempts: readonly Attempt[],
  source: "account" | "browser",
  hasPlus: boolean,
  now = new Date(),
  questions: readonly T[] = [],
  daily: readonly T[] = [],
) {
  if (source === "browser" || hasPlus) return daily;
  const today = practiceDay(now, source);
  const previous = new Set(
    attempts
      .filter((attempt) => practiceDay(new Date(attempt.at), source) < today)
      .map((attempt) => attempt.questionId),
  );
  const curated = new Set(daily.map((question) => question.id));
  return [...daily, ...questions.filter((question) => !curated.has(question.id))]
    .filter((question) => !previous.has(question.id))
    .slice(0, 5);
}

export function dailyMissionProgress<T extends MissionQuestion>(
  attempts: readonly Attempt[],
  source: "account" | "browser",
  hasPlus: boolean,
  now = new Date(),
  questions: readonly T[] = [],
  daily: readonly T[] = [],
) {
  const mission = missionForDay(attempts, source, hasPlus, now, questions, daily);
  return progressForMission(attempts, source, hasPlus, mission, now);
}

export function progressForMission<T extends MissionQuestion>(
  attempts: readonly Attempt[],
  source: "account" | "browser",
  hasPlus: boolean,
  mission: readonly T[],
  now = new Date(),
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
  const completed = answered.length;
  const usedToday =
    source === "account" ? today.length : new Set(today.map((attempt) => attempt.questionId)).size;

  return {
    day,
    mission,
    answered,
    completed,
    correct: answered.filter((attempt) => attempt.correct).length,
    next: mission.find((question) => !latest.has(question.id)),
    finished: mission.length > 0 && completed === mission.length,
    usedToday,
    limitReached: !hasPlus && usedToday >= 5,
  };
}
