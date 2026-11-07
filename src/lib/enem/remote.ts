import { z } from "zod";

export const SELF_HOSTED_ENEM = import.meta.env["VITE_ENEM_SELF_HOSTED"] === "true";
export const savedAttemptSchema = z.object({
  requestId: z.uuid(),
  questionId: z.string(),
  selected: z.number().int().min(0).max(4),
  correct: z.boolean(),
  at: z.iso.datetime({ offset: true }),
});
export const snapshotSchema = z.object({
  id: z.uuid(),
  hasPlus: z.boolean(),
  attempts: z.array(savedAttemptSchema),
});
export const correctionSchema = savedAttemptSchema.extend({
  answer: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  explanation: z.array(z.string()),
});
export type Correction = z.infer<typeof correctionSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;

export class EnemApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function enemRequest(path: string, data?: unknown, owner?: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("/api/enem" + path, {
      method: data === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        ...(data === undefined ? {} : { "Content-Type": "application/json" }),
        ...(owner ? { "X-Focli-Account": owner } : {}),
      },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
    const value = await response.json();
    if (!response.ok)
      throw new EnemApiError(
        response.status,
        typeof value?.error === "string"
          ? value.error
          : "Não foi possível concluir. Tente novamente.",
      );
    return value;
  } catch (error) {
    if (error instanceof EnemApiError) throw error;
    throw new Error("Não foi possível conectar. Confira sua conexão e tente novamente.");
  } finally {
    window.clearTimeout(timeout);
  }
}
