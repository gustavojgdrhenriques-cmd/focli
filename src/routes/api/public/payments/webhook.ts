import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook, createStripeClient } from "@/lib/stripe.server";

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function fields(subscription: any) {
  const item = subscription.items?.data?.[0];
  const priceId = item?.price?.lookup_key || item?.price?.metadata?.lovable_external_id || item?.price?.id;
  const productId = typeof item?.price?.product === "string" ? item.price.product : item?.price?.product?.id;
  const ps = item?.current_period_start ?? subscription.current_period_start;
  const pe = item?.current_period_end ?? subscription.current_period_end;
  return {
    price_id: priceId,
    product_id: productId ?? "",
    status: subscription.status,
    current_period_start: ps ? new Date(ps * 1000).toISOString() : null,
    current_period_end: pe ? new Date(pe * 1000).toISOString() : null,
    cancel_at_period_end: subscription.cancel_at_period_end || false,
    updated_at: new Date().toISOString(),
  };
}

async function handle(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);
  if (!['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'].includes(event.type)) return;
  // Retrieve the current Stripe state so retries and out-of-order events cannot
  // overwrite a newer subscription status with an older payload.
  const sub = await createStripeClient(env).subscriptions.retrieve(event.data.object.id);
  const supabase = await db();
  const userId = sub.metadata?.['userId'];
  if (!userId || !/^[0-9a-f-]{36}$/i.test(userId)) throw new Error('Missing subscription owner');
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
  const existing = await supabase.from('subscriptions').select('user_id,environment').eq('stripe_subscription_id', sub.id).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data && (existing.data.user_id !== userId || existing.data.environment !== env)) throw new Error('Subscription ownership conflict');
  const { error } = await supabase.from('subscriptions').upsert({ ...fields(sub), user_id: userId, stripe_subscription_id: sub.id, stripe_customer_id: customerId, environment: env }, { onConflict: 'stripe_subscription_id' });
  if (error) throw error;
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") return new Response('Invalid environment', { status: 400 });
        try {
          await handle(request, rawEnv);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
