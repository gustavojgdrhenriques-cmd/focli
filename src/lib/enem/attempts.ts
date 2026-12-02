import { z } from "zod";
import { practiceDay } from "./contracts";

const attemptSchema = z.object({
  questionId: z.string().min(1),
  selected: z.number().int().min(0).max(4),
  correct: z.boolean(),
  at: z.iso.datetime({ offset: true }),
  correctAnswer: z.number().int().min(0).max(4).optional(),
});

const attemptsSchema = z.array(attemptSchema);

export type Attempt = z.infer<typeof attemptSchema>;

export type ErrorRow = {
  questionId: string;
  firstError: Attempt;
  lastAttempt: Attempt;
  wrongCount: number;
};

export function keyFor(owner: string): string {
  return `focli:enem:attempts:v1:${encodeURIComponent(owner)}`;
}

export function readAttempts(storage: Pick<Storage, "getItem">, owner: string): Attempt[] {
  try {
    const value = storage.getItem(keyFor(owner));
    if (value === null) return [];
    const parsed = attemptsSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function writeAttempts(
  storage: Pick<Storage, "setItem">,
  owner: string,
  attempts: Attempt[],
): void {
  storage.setItem(keyFor(owner), JSON.stringify(attemptsSchema.parse(attempts)));
}

export function summarizeErrors(attempts: readonly Attempt[]): ErrorRow[] {
  const byQuestion = new Map<
    string,
    { firstError?: Attempt; lastAttempt: Attempt; wrongCount: number }
  >();
  for (const attempt of attempts) {
    const row = byQuestion.get(attempt.questionId) ?? {
      lastAttempt: attempt,
      wrongCount: 0,
    };
    const time = Date.parse(attempt.at);
    if (time >= Date.parse(row.lastAttempt.at)) row.lastAttempt = attempt;
    if (!attempt.correct) {
      row.wrongCount++;
      if (!row.firstError || time < Date.parse(row.firstError.at)) row.firstError = attempt;
    }
    byQuestion.set(attempt.questionId, row);
  }

  return Array.from(byQuestion.entries())
    .flatMap(([questionId, row]) =>
      row.firstError ? [{ questionId, ...row, firstError: row.firstError }] : [],
    )
    .sort((a, b) => Date.parse(b.lastAttempt.at) - Date.parse(a.lastAttempt.at));
}

const millisecondsPerDay = 86_400_000;

function dayNumber(date: Date, source: "account" | "browser"): number {
  return Date.parse(practiceDay(date, source) + "T00:00:00Z") / millisecondsPerDay;
}

export function practiceStreak(
  attempts: readonly Attempt[],
  now = new Date(),
  source: "account" | "browser" = "browser",
): number {
  const practicedDays = new Set(attempts.map(({ at }) => dayNumber(new Date(at), source)));
  const today = dayNumber(now, source);
  if (!Number.isFinite(today)) return 0;
  let day = practicedDays.has(today) ? today : today - 1;
  let streak = 0;
  while (practicedDays.has(day)) {
    streak++;
    day--;
  }
  return streak;
}
