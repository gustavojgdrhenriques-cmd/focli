import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";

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
  const sub = event.data.object;
  const supabase = await db();
  switch (event.type) {
    case "customer.subscription.created": {
      const userId = sub.metadata?.userId;
      if (!userId) return;
      await supabase.from("subscriptions").upsert(
        { ...fields(sub), user_id: userId, stripe_subscription_id: sub.id, stripe_customer_id: sub.customer, environment: env },
        { onConflict: "stripe_subscription_id" },
      );
      break;
    }
    case "customer.subscription.updated":
      await supabase.from("subscriptions").update(fields(sub)).eq("stripe_subscription_id", sub.id).eq("environment", env);
      break;
    case "customer.subscription.deleted":
      await supabase.from("subscriptions").update({ status: "canceled", updated_at: new Date().toISOString() })
        .eq("stripe_subscription_id", sub.id).eq("environment", env);
      break;
    default:
      console.log("Unhandled event:", event.type);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") return Response.json({ received: true, ignored: "invalid env" });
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
