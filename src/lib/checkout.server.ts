import type Stripe from "stripe";
import type { StripeEnv } from "./stripe.server";
import type { AttemptInput, CheckoutReservations } from "./checkout-reservation.server";

export class CheckoutUnavailable extends Error {}
const processing = () =>
  new CheckoutUnavailable(
    "Já existe um pagamento em processamento. Aguarde a confirmação ou gerencie sua assinatura.",
  );

export async function prepareCheckout(
  input: AttemptInput,
  environment: StripeEnv,
  reservations: CheckoutReservations,
  stripe: Stripe,
  now = Date.now(),
) {
  let attempt = await reservations.claim(input);
  if (!attempt)
    throw new CheckoutUnavailable(
      "Seu checkout está sendo preparado. Tente novamente em instantes.",
    );
  try {
    if (attempt.environment !== environment || attempt.user_id !== input.userId)
      throw new Error("Checkout configuration changed");
    for (let pass = 0; pass < 2; pass += 1) {
      // Stripe can prune idempotency keys after 24h. An ambiguous old attempt
      // requires reconciliation, never a new create with a potentially pruned key.
      if (
        !attempt.stripe_session_id &&
        (!Number.isFinite(Date.parse(attempt.started_at)) ||
          now - Date.parse(attempt.started_at) >= 20 * 60 * 60 * 1000)
      ) {
        throw new CheckoutUnavailable(
          "Um checkout anterior precisa ser verificado. Entre em contato com o suporte antes de tentar novamente.",
        );
      }
      if (!attempt.stripe_customer_id) {
        const found = await stripe.customers.search({
          query: `metadata['userId']:'${input.userId}'`,
          limit: 1,
        });
        const customer =
          found.data[0] ??
          (await stripe.customers.create(
            {
              ...(attempt.customer_email ? { email: attempt.customer_email } : {}),
              metadata: { userId: input.userId },
            },
            { idempotencyKey: `focli:customer:${attempt.attempt_id}` },
          ));
        attempt = await reservations.save(attempt, { customerId: customer.id });
      }
      const customerId = attempt.stripe_customer_id;
      if (!customerId) throw new Error("Customer missing");
      let session: Stripe.Checkout.Session;
      if (attempt.stripe_session_id) {
        session = await stripe.checkout.sessions.retrieve(attempt.stripe_session_id);
      } else {
        const subscriptions = await stripe.subscriptions.list({
          customer: customerId,
          status: "all",
          limit: 100,
        });
        if (
          subscriptions.has_more ||
          subscriptions.data.some((sub) => !["canceled", "incomplete_expired"].includes(sub.status))
        )
          throw processing();
        if (!attempt.stripe_price_id) {
          const prices = await stripe.prices.list({
            lookup_keys: [attempt.price_id],
            active: true,
          });
          const price = prices.data[0];
          if (!price || price.livemode !== (environment === "live"))
            throw new Error("Price unavailable");
          attempt = await reservations.save(attempt, { priceId: price.id });
        }
        // Reconcile open sessions created before this rollout or before a save
        // failed. Never leave another payable session open for this customer.
        const open = await stripe.checkout.sessions.list({
          customer: customerId,
          status: "open",
          limit: 100,
        });
        if (open.has_more) throw processing();
        const recovered = open.data.find(
          (s) =>
            s.metadata?.["checkout_attempt_id"] === attempt!.attempt_id &&
            s.metadata?.["userId"] === input.userId,
        );
        for (const old of open.data) {
          if (
            old.id !== recovered?.id &&
            old.mode === "subscription" &&
            old.metadata?.["userId"] === input.userId
          ) {
            const expired = await stripe.checkout.sessions.expire(
              old.id,
              {},
              { idempotencyKey: `focli:expire:${old.id}` },
            );
            if (expired.status !== "expired") throw processing();
          }
        }
        session =
          recovered ??
          (await stripe.checkout.sessions.create(
            {
              line_items: [{ price: attempt.stripe_price_id!, quantity: 1 }],
              mode: "subscription",
              ui_mode: "embedded_page",
              return_url: attempt.return_url,
              customer: customerId,
              automatic_tax: { enabled: true },
              customer_update: { address: "auto" },
              metadata: {
                userId: input.userId,
                managed_payments: "false",
                checkout_attempt_id: attempt.attempt_id,
              },
              subscription_data: { metadata: { userId: input.userId } },
            } as Stripe.Checkout.SessionCreateParams,
            { idempotencyKey: `focli:checkout:${attempt.attempt_id}` },
          ));
        attempt = await reservations.save(attempt, { sessionId: session.id });
        // Idempotent POST responses are cached snapshots. Re-read before reuse
        // so a completed/expired session is never treated as still payable.
        session = await stripe.checkout.sessions.retrieve(session.id);
      }
      const owner = typeof session.customer === "string" ? session.customer : session.customer?.id;
      if (
        owner !== customerId ||
        session.metadata?.["userId"] !== input.userId ||
        session.metadata?.["checkout_attempt_id"] !== attempt.attempt_id ||
        session.return_url !== attempt.return_url ||
        session.livemode !== (environment === "live")
      )
        throw new Error("Checkout ownership mismatch");
      if (session.status === "complete") {
        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;
        if (!subscriptionId) throw processing();
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const subscriptionOwner =
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer.id;
        if (
          subscription.metadata["userId"] !== input.userId ||
          subscriptionOwner !== customerId ||
          !["canceled", "incomplete_expired"].includes(subscription.status)
        )
          throw processing();
        // A completed checkout cannot be paid again. A terminal subscription
        // permits resubscription after the server entitlement check denied access.
        attempt = await reservations.rotate(attempt, input);
        continue;
      }
      if (
        session.status === "open" &&
        attempt.price_id === input.priceId &&
        attempt.return_url === input.returnUrl
      ) {
        if (!session.client_secret) throw new Error("Checkout secret missing");
        return { clientSecret: session.client_secret };
      }
      if (session.status === "open") {
        session = await stripe.checkout.sessions.expire(
          session.id,
          {},
          { idempotencyKey: `focli:expire:${session.id}` },
        );
      }
      if (session.status !== "expired") throw processing();
      attempt = await reservations.rotate(attempt, input);
    }
    throw processing();
  } finally {
    try {
      await reservations.release(attempt);
    } catch {
      console.error("Checkout reservation release failed; lease will expire.");
    }
  }
}
