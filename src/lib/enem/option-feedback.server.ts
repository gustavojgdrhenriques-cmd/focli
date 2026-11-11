import entries from "./option-feedback-data.json";

export type OptionReasons = readonly [string, string, string, string, string];

export const reviewedOptionFeedback: Readonly<
  Record<string, { answerIndex: number; reasons: readonly string[] }>
> = entries;

export function getOptionReasons(
  questionId: string,
  answerIndex: number,
): OptionReasons | undefined {
  const entry = Object.hasOwn(reviewedOptionFeedback, questionId)
    ? reviewedOptionFeedback[questionId]
    : undefined;
  if (
    entry?.answerIndex !== answerIndex ||
    entry.reasons.length !== 5 ||
    entry.reasons.some((reason) => !reason.trim())
  )
    return;
  const [a, b, c, d, e] = entry.reasons;
  return [a!, b!, c!, d!, e!];
}
