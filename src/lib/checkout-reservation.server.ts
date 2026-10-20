import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CheckoutUnavailable } from "./checkout-errors.server";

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
  provider_operation: z.enum(["customer", "checkout", "expire"]).nullable().optional(),
  provider_state: z.enum(["inflight", "uncertain"]).nullable().optional(),
  provider_target: z.string().nullable().optional(),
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
  begin(
    attempt: CheckoutAttempt,
    kind: "customer" | "checkout" | "expire",
    target?: string,
  ): Promise<CheckoutAttempt>;
  uncertain(attempt: CheckoutAttempt): Promise<void>;
  finishExpiry(attempt: CheckoutAttempt): Promise<CheckoutAttempt>;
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
      ...(input.email == null ? {} : { p_email: input.email }),
    });
    if (result.error) throw new Error("Checkout reservation unavailable");
    if (
      result.data &&
      typeof result.data === "object" &&
      !Array.isArray(result.data) &&
      result.data["busy"] === true
    ) {
      if (result.data["reconciliation_required"] === true)
        throw new CheckoutUnavailable(
          "Um checkout anterior precisa de reconciliação segura. Entre em contato com o suporte.",
        );
      return null;
    }
    return attemptSchema.parse(result.data);
  },
  async save(attempt, fields) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      ...identifiers(attempt),
      p_action: "save",
      ...(fields.customerId == null ? {} : { p_customer_id: fields.customerId }),
      ...(fields.priceId == null ? {} : { p_stripe_price_id: fields.priceId }),
      ...(fields.sessionId == null ? {} : { p_session_id: fields.sessionId }),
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
  async begin(attempt, kind, target) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      ...identifiers(attempt),
      p_action: `begin_${kind}`,
      ...(target == null ? {} : { p_session_id: target }),
    });
    if (result.error)
      throw new CheckoutUnavailable(
        "Não foi possível confirmar a reserva do checkout. Tente novamente ou procure o suporte.",
      );
    const current = attemptSchema.parse(result.data);
    // Fail closed during partial rollout: an old RPC must never authorize a POST.
    if (
      current.provider_operation !== kind ||
      current.provider_state !== "inflight" ||
      (current.provider_target ?? null) !== (target ?? null) ||
      current.attempt_id !== attempt.attempt_id ||
      current.lease_token !== attempt.lease_token ||
      current.user_id !== attempt.user_id ||
      current.environment !== attempt.environment
    )
      throw new Error("Checkout operation not confirmed");
    return current;
  },
  async uncertain(attempt) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      ...identifiers(attempt),
      p_action: "uncertain",
    });
    if (result.error) throw new Error("Checkout reconciliation required");
  },
  async finishExpiry(attempt) {
    const result = await supabaseAdmin.rpc("manage_checkout_attempt", {
      ...identifiers(attempt),
      p_action: "finish_expire",
      ...(attempt.provider_target == null ? {} : { p_session_id: attempt.provider_target }),
    });
    if (result.error) throw new Error("Checkout expiry confirmation unavailable");
    return attemptSchema.parse(result.data);
  },
};
