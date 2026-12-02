import type { ErrorRow } from "./attempts";
import { questionFiltersSchema } from "./bank-view";
import { filterQuestionList, type Area, type Filters, type PublicQuestion } from "./catalog";

declare module "@tanstack/react-router" {
  interface HistoryState {
    focliEnemReview?: Filters;
  }
}

export function readReviewFilters(state: unknown): Filters | undefined {
  return questionFiltersSchema.safeParse(state).data;
}

function firstErrorOrder(a: ErrorRow, b: ErrorRow) {
  return (
    Date.parse(a.firstError.at) - Date.parse(b.firstError.at) ||
    a.questionId.localeCompare(b.questionId)
  );
}

export function nextPendingReview(
  errors: readonly ErrorRow[],
  filters: Filters,
  questions: readonly PublicQuestion[] = [],
  afterQuestionId?: string,
) {
  const byId = new Map(questions.map((question) => [question.id, question]));
  const anchor = errors.find((entry) => entry.questionId === afterQuestionId);
  if (afterQuestionId && !anchor) return undefined;

  // The first error stays in place when another attempt is saved.
  const candidates = errors
    .filter(
      (entry) => !entry.lastAttempt.correct && (!anchor || firstErrorOrder(entry, anchor) > 0),
    )
    .sort(firstErrorOrder)
    .flatMap((entry) => {
      const question = byId.get(entry.questionId);
      return question ? [question] : [];
    });
  return filterQuestionList(filters, candidates)[0];
}

export function studyFromPendingErrors(
  errors: readonly ErrorRow[],
  questions: readonly PublicQuestion[] = [],
) {
  const byId = new Map(questions.map((question) => [question.id, question]));
  const grouped = new Map<string, { area: Area; subject: string | undefined; count: number }>();
  for (const entry of errors) {
    if (entry.lastAttempt.correct) continue;
    const question = byId.get(entry.questionId);
    if (!question) continue;
    const key = question.area + ":" + (question.subject ?? "");
    const group = grouped.get(key);
    if (group) group.count++;
    else grouped.set(key, { area: question.area, subject: question.subject, count: 1 });
  }
  const mostMissed = [...grouped.values()].sort((a, b) => b.count - a.count)[0];
  return mostMissed && mostMissed.count >= 2 ? mostMissed : undefined;
}
