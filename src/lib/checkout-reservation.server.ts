import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const attemptSchema = z.object({
  user_id: z.string().uuid(),
  environment: z.enum(["sandbox", "live"]),
  attempt_id: z.string().uuid(),
  lease_token: z.string().uuid(),
  price_id: z.enum(["premium_monthly", "premium_yearly"]),
  return_url: z.string().url(),
  customer_email: z.string().nullable(),
  stripe_customer_id: z.string().nullable(),
  stripe_price_id: z.string().nullable(),
  stripe_session_id: z.string().nullable(),
  started_at: z.string(),
});
export type CheckoutAttempt = z.infer<typeof attemptSchema>;
export type AttemptInput = {
  userId: string;
  priceId: "premium_monthly" | "premium_yearly";
  returnUrl: string;
  email: string | null;
};
export interface CheckoutReservations {
  claim(input: AttemptInput): Promise<CheckoutAttempt | null>;
  save(
    attempt: CheckoutAttempt,
    fields: { customerId?: string; priceId?: string; sessionId?: string },
  ): Promise<CheckoutAttempt>;
  rotate(attempt: CheckoutAttempt, input: AttemptInput): Promise<CheckoutAttempt>;
  release(attempt: CheckoutAttempt): Promise<void>;
}
const identifiers = (a: CheckoutAttempt) => ({
  p_user_id: a.user_id,
  p_attempt_id: a.attempt_id,
  p_lease_token: a.lease_token,
});
export const checkoutReservations: CheckoutReservations = {
  async claim(input) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      p_action: "claim",
      p_user_id: input.userId,
      p_price_id: input.priceId,
      p_return_url: input.returnUrl,
      ...(input.email ? { p_email: input.email } : {}),
    });
    if (result.error) throw new Error("Checkout reservation unavailable");
    if (
      result.data &&
      typeof result.data === "object" &&
      !Array.isArray(result.data) &&
      result.data["busy"] === true
    )
      return null;
    return attemptSchema.parse(result.data);
  },
  async save(attempt, fields) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      ...identifiers(attempt),
      p_action: "save",
      ...(fields.customerId !== undefined ? { p_customer_id: fields.customerId } : {}),
      ...(fields.priceId !== undefined ? { p_stripe_price_id: fields.priceId } : {}),
      ...(fields.sessionId !== undefined ? { p_session_id: fields.sessionId } : {}),
    });
    if (result.error) throw new Error("Checkout reservation changed");
    return attemptSchema.parse(result.data);
  },
  async rotate(attempt, input) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      ...identifiers(attempt),
      p_action: "rotate",
      p_price_id: input.priceId,
      p_return_url: input.returnUrl,
    });
    if (result.error) throw new Error("Checkout reservation changed");
    return attemptSchema.parse(result.data);
  },
  async release(attempt) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      ...identifiers(attempt),
      p_action: "release",
    });
    if (result.error) throw new Error("Checkout reservation changed");
  },
};
