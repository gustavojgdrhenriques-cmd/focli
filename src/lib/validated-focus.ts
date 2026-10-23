import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const attemptSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  selected_duration_seconds: z.union([
    z.literal(300),
    z.literal(900),
    z.literal(1500),
    z.literal(2700),
  ]),
  status: z.enum(["running", "paused", "completed", "expired", "cancelled"]),
  started_at: z.string(),
  running_since: z.string().nullable(),
  accumulated_seconds: z.number().nonnegative(),
  completed_at: z.string().nullable(),
  expires_at: z.string(),
  revision: z.number().int().nonnegative(),
});
const eventSchema = z.object({
  attempt_id: z.string().uuid(),
  eligible_minutes: z.number().int().min(0).max(45),
  competitive_xp: z.number().int().min(0).max(45),
  competitive_date: z.string(),
});
const responseSchema = z.object({
  attempt: attemptSchema.nullable(),
  event: eventSchema.nullable(),
  created: z.boolean().optional(),
});

export type ValidatedFocusAttempt = z.infer<typeof attemptSchema>;
export type ValidatedFocusResponse = z.infer<typeof responseSchema>;
export type FocusAction = "start" | "get" | "pause" | "resume" | "complete" | "cancel";

export function countdownSecondsUntil(endsAt: number, now = Date.now()) {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export function remainingFocusSeconds(attempt: ValidatedFocusAttempt, now = Date.now()) {
  const running =
    attempt.status === "running" && attempt.running_since
      ? Math.max(0, (now - Date.parse(attempt.running_since)) / 1000)
      : 0;
  return Math.max(
    0,
    Math.ceil(attempt.selected_duration_seconds - attempt.accumulated_seconds - running),
  );
}

export async function manageValidatedFocus(
  action: FocusAction,
  args: { attemptId?: string; durationSeconds?: number; revision?: number } = {},
): Promise<ValidatedFocusResponse> {
  const { data, error } = await supabase.rpc("manage_validated_focus", {
    p_action: action,
    ...(args.attemptId === undefined ? {} : { p_attempt_id: args.attemptId }),
    ...(args.durationSeconds === undefined ? {} : { p_duration_seconds: args.durationSeconds }),
    ...(args.revision === undefined ? {} : { p_revision: args.revision }),
  });
  if (error) throw error;
  const result = responseSchema.parse(data);
  if (result.event && result.attempt && result.event.attempt_id !== result.attempt.id)
    throw new Error("Resposta de foco inconsistente.");
  return result;
}
