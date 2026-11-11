import type { Attempt } from "./attempts";
import { AREAS, QUESTIONS_BY_ID, SUBJECTS, type Area } from "./catalog";
import { practiceDay } from "./contracts";

export type StudyPeriod = 7 | 30 | "all";
type Source = "account" | "browser";

type AnswerCounts = {
  answered: number;
  firstCorrect: number;
  latestCorrect: number;
  recovered: number;
  pending: number;
};

type QuestionHistory = {
  firstTime: number;
  latestTime: number;
  firstCorrect: boolean;
  latestCorrect: boolean;
  hadError: boolean;
};

function emptyCounts(): AnswerCounts {
  return { answered: 0, firstCorrect: 0, latestCorrect: 0, recovered: 0, pending: 0 };
}

function countQuestion(counts: AnswerCounts, history: QuestionHistory) {
  counts.answered++;
  if (history.firstCorrect) counts.firstCorrect++;
  if (history.latestCorrect) counts.latestCorrect++;
  if (history.hadError) {
    if (history.latestCorrect) counts.recovered++;
    else counts.pending++;
  }
}

const dayMilliseconds = 86_400_000;

function dayOffset(day: string, offset: number) {
  const at = Date.parse(day + "T00:00:00Z") + offset * dayMilliseconds;
  return new Date(at).toISOString().slice(0, 10);
}

export function buildStudyProgress(
  attempts: readonly Attempt[],
  source: Source,
  period: StudyPeriod,
  now = new Date(),
) {
  const today = practiceDay(now, source);
  const firstDay = period === "all" ? null : dayOffset(today, 1 - period);
  const activity = Array.from({ length: 7 }, (_, index) => ({
    day: dayOffset(today, index - 6),
    attempts: 0,
  }));
  const activityByDay = new Map(activity.map((entry) => [entry.day, entry]));
  const practicedDays = new Set<string>();
  const covered = new Set<string>();
  const byQuestion = new Map<string, QuestionHistory>();
  let totalAttempts = 0;
  let correctAttempts = 0;
  const nowTime = now.getTime();

  for (const attempt of attempts) {
    const time = Date.parse(attempt.at);
    if (!Number.isFinite(time) || time > nowTime) continue;

    const day = practiceDay(new Date(time), source);
    practicedDays.add(day);
    const activityDay = activityByDay.get(day);
    if (activityDay) activityDay.attempts++;
    if (QUESTIONS_BY_ID.has(attempt.questionId)) covered.add(attempt.questionId);

    if (firstDay !== null && day < firstDay) continue;
    totalAttempts++;
    if (attempt.correct) correctAttempts++;
    const entry = byQuestion.get(attempt.questionId);
    if (!entry) {
      byQuestion.set(attempt.questionId, {
        firstTime: time,
        latestTime: time,
        firstCorrect: attempt.correct,
        latestCorrect: attempt.correct,
        hadError: !attempt.correct,
      });
      continue;
    }

    if (time < entry.firstTime) {
      entry.firstTime = time;
      entry.firstCorrect = attempt.correct;
    }
    if (time >= entry.latestTime) {
      entry.latestTime = time;
      entry.latestCorrect = attempt.correct;
    }
    if (!attempt.correct) entry.hadError = true;
  }

  const total = emptyCounts();
  const areas = AREAS.map((area) => ({
    area,
    ...emptyCounts(),
    subjects: SUBJECTS[area].map((subject) => ({ subject, ...emptyCounts() })),
    unclassified: emptyCounts(),
  }));
  const byArea = new Map<Area, (typeof areas)[number]>(areas.map((row) => [row.area, row]));
  for (const [questionId, history] of byQuestion) {
    countQuestion(total, history);
    const question = QUESTIONS_BY_ID.get(questionId);
    if (!question) continue;

    const row = byArea.get(question.area);
    if (!row) continue;
    countQuestion(row, history);
    const subject = row.subjects.find((entry) => entry.subject === question.subject);
    countQuestion(subject ?? row.unclassified, history);
  }

  let streak = 0;
  let activeDay = practicedDays.has(today) ? today : dayOffset(today, -1);
  while (practicedDays.has(activeDay)) {
    streak++;
    activeDay = dayOffset(activeDay, -1);
  }

  return {
    total,
    areas,
    totalAttempts,
    correctAttempts,
    streak,
    activity,
    coverage: { answered: covered.size, catalog: QUESTIONS_BY_ID.size },
  };
}

const studyMilestones = [5, 25, 75, 150] as const;

export function mascotStudyMilestone(attempts: readonly Attempt[]) {
  const answered = new Set(
    attempts
      .map(({ questionId }) => questionId)
      .filter((questionId) => QUESTIONS_BY_ID.has(questionId)),
  ).size;
  const reached = studyMilestones.filter((threshold) => threshold <= answered).length;
  const next = studyMilestones.find((threshold) => threshold > answered) ?? null;
  return { answered, reached, next, total: studyMilestones.length };
}
