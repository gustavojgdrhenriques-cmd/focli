import { z } from "zod";

export const accountInput = z.object({ userId: z.uuid() });
export const submitInput = accountInput.extend({
  requestId: z.uuid(),
  questionId: z.string().min(1).max(160),
  selected: z.number().int().min(0).max(4),
});
export const savedAttemptSchema = z.object({
  id: z.uuid(),
  questionId: z.string().min(1),
  selected: z.number().int().min(0).max(4),
  correct: z.boolean(),
  at: z.iso.datetime({ offset: true }),
});
export const studySnapshotSchema = z.object({
  userId: z.uuid(),
  hasPlus: z.boolean(),
  attempts: z.array(savedAttemptSchema),
});
export const correctionSchema = savedAttemptSchema
  .extend({
    answerIndex: z.number().int().min(0).max(4),
    explanation: z.array(z.string()).nullable(),
    hasPlus: z.boolean(),
  })
  .refine((value) => value.correct === (value.selected === value.answerIndex));
export type SavedAttempt = z.infer<typeof savedAttemptSchema>;
export type StudySnapshot = z.infer<typeof studySnapshotSchema>;
export type Correction = z.infer<typeof correctionSchema>;

const accountPracticeDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Fortaleza",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function practiceDay(date = new Date(), source: "account" | "browser" = "browser"): string {
  if (source === "account") {
    const parts = accountPracticeDate.formatToParts(date);
    const part = (name: string) => parts.find((value) => value.type === name)?.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export const solutionInput = accountInput.extend({ questionId: z.string().min(1).max(160) });
export const solutionSchema = z.object({
  questionId: z.string().min(1),
  answerIndex: z.number().int().min(0).max(4),
  explanation: z.array(z.string()),
});

export class PendingAttemptConflict extends Error {
  constructor(public readonly selected: number) {
    super(
      `Há uma resposta anterior pendente. Confirme a alternativa ${String.fromCharCode(65 + selected)} para recuperar o registro.`,
    );
    this.name = "PendingAttemptConflict";
  }
}
