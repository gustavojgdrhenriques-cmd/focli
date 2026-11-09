import type { ErrorRow } from "./attempts";
import { questionFiltersSchema } from "./bank-view";
import { filterQuestions, QUESTIONS_BY_ID, type Filters } from "./catalog";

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
  afterQuestionId?: string,
) {
  const anchor = errors.find((entry) => entry.questionId === afterQuestionId);
  if (afterQuestionId && !anchor) return undefined;

  // The first error stays in place when another attempt is saved.
  const candidates = errors
    .filter(
      (entry) => !entry.lastAttempt.correct && (!anchor || firstErrorOrder(entry, anchor) > 0),
    )
    .sort(firstErrorOrder)
    .flatMap((entry) => {
      const question = QUESTIONS_BY_ID.get(entry.questionId);
      return question ? [question] : [];
    });
  return filterQuestions(filters, candidates)[0];
}
