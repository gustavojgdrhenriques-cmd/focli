import { createFileRoute } from "@tanstack/react-router";
import { handleCaktoWebhook, type ApplyCaktoOrder } from "@/lib/cakto-webhook.server";

const applyOrder: ApplyCaktoOrder = async (notice, days) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const paidFrom = notice.state === "paid" ? notice.eventAt : undefined;
  const paidUntil = paidFrom
    ? new Date(Date.parse(paidFrom) + days * 86_400_000).toISOString()
    : undefined;
  const { data, error } = await supabaseAdmin
    .rpc("apply_cakto_order", {
      p_environment: "live", // This webhook is paired with the production Cakto connection.
      p_product_id: notice.productId,
      p_offer_id: notice.offerId,
      p_subscription_id: notice.subscriptionId,
      p_order_id: notice.orderId,
      // Generated RPC args omit nullability; NULL intentionally skips the period identity check.
      p_subscription_period: notice.period as number,
      p_payment_state: notice.state,
      p_order_created_at: notice.orderCreatedAt,
      p_event_at: notice.eventAt,
      ...(notice.callback ? { p_callback: notice.callback } : {}),
      ...(paidFrom && paidUntil ? { p_paid_from: paidFrom, p_paid_until: paidUntil } : {}),
    })
    .abortSignal(AbortSignal.timeout(5000));
  if (error || typeof data !== "string") throw new Error("Cakto order was not stored");
  try {
    const { notifyCaktoCheckoutCompleted } = await import("@/lib/ga4-measurement.server");
    await notifyCaktoCheckoutCompleted(notice, data);
  } catch {
    // Measurement must not change the stored order outcome.
  }
  return data;
};

export const Route = createFileRoute("/api/public/payments/cakto-webhook")({
  staticData: { sitemap: false },
  server: { handlers: { POST: ({ request }) => handleCaktoWebhook(request, applyOrder) } },
});
