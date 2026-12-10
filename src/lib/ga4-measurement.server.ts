import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { CaktoOrderNotice } from "@/lib/cakto-webhook.server";

const COLLECT_URL = "https://www.google-analytics.com/mp/collect";
const MEASUREMENT_ID = /^G-[A-Z0-9]{4,32}$/;
const ATTEMPTS = 2;
const ATTEMPT_TIMEOUT_MS = 2000;
const plans = ["premium_monthly", "premium_quarterly", "premium_yearly"] as const;

export function buildCheckoutCompletedEvent(input: {
  clientId: string;
  userId: string;
  plan: (typeof plans)[number];
  orderId: string;
  eventAt: string;
  debug: boolean;
}) {
  const eventAt = Date.parse(input.eventAt);
  return {
    client_id: input.clientId,
    user_id: input.userId,
    ...(Number.isFinite(eventAt) ? { timestamp_micros: Math.round(eventAt * 1000) } : {}),
    events: [
      {
        name: "checkout_completed" as const,
        params: {
          provider: "cakto" as const,
          plan: input.plan,
          engagement_time_msec: 1,
          transaction_id: input.orderId,
          ...(input.debug ? { debug_mode: 1 as const } : {}),
        },
      },
    ],
  };
}

async function postCollect(url: URL, body: string): Promise<void> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        redirect: "manual",
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      const retry = response.status >= 500;
      await response.body?.cancel().catch(() => undefined);
      if (!retry) return;
    } catch {
      // A network error or timeout is retried by the next attempt.
    }
  }
}

const checkoutContext = z.object({
  clientId: z
    .string()
    .regex(/^[0-9]{1,20}\.[0-9]{1,20}$/)
    .nullable(),
  plan: z.enum(plans),
  userId: z.uuid(),
});

/**
 * Sends checkout_completed after a Cakto order is already stored.
 * Never throws: a GA4 failure must not change the webhook outcome.
 */
export async function notifyCaktoCheckoutCompleted(
  notice: CaktoOrderNotice,
  outcome: string,
): Promise<void> {
  try {
    if (outcome !== "applied" || notice.state !== "paid") return;
    const measurementId = process.env["GA4_MEASUREMENT_ID"];
    const apiSecret = process.env["GA4_API_SECRET"];
    if (!measurementId || !apiSecret || !MEASUREMENT_ID.test(measurementId)) return;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Not in the generated types until its migration is applied; a missing function only skips analytics.
    const context = await (supabaseAdmin as unknown as SupabaseClient)
      .rpc("ga4_checkout_context", {
        p_environment: "live",
        p_order_id: notice.orderId,
      })
      .abortSignal(AbortSignal.timeout(1500));
    if (context.error || context.data == null) return;
    const parsed = checkoutContext.safeParse(context.data);
    if (!parsed.success || !parsed.data.clientId) return;

    const url = new URL(COLLECT_URL);
    url.searchParams.set("measurement_id", measurementId);
    url.searchParams.set("api_secret", apiSecret);
    await postCollect(
      url,
      JSON.stringify(
        buildCheckoutCompletedEvent({
          clientId: parsed.data.clientId,
          userId: parsed.data.userId,
          plan: parsed.data.plan,
          orderId: notice.orderId,
          eventAt: notice.eventAt,
          debug: process.env["GA4_DEBUG_MODE"] === "true",
        }),
      ),
    );
  } catch {
    // The order is already stored. Losing the analytics event is preferable to a webhook failure.
  }
}
