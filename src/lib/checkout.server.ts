import type Stripe from "stripe";
import type { StripeEnv } from "./stripe.server";
import type {
  AttemptInput,
  CheckoutAttempt,
  CheckoutReservations,
} from "./checkout-reservation.server";
import { CheckoutUnavailable } from "./checkout-errors.server";

export { CheckoutUnavailable } from "./checkout-errors.server";
const processing = () =>
  new CheckoutUnavailable(
    "Já existe um pagamento em processamento. Aguarde a confirmação ou gerencie sua assinatura.",
  );

export async function prepareCheckout(
  input: AttemptInput,
  environment: StripeEnv,
  reservations: CheckoutReservations,
  stripe: Stripe,
  now: number | (() => number) = Date.now,
) {
  const claimed = await reservations.claim(input);
  if (!claimed)
    throw new CheckoutUnavailable(
      "Seu checkout está sendo preparado. Tente novamente em instantes.",
    );
  let attempt: CheckoutAttempt = claimed;
  const timestamp = typeof now === "number" ? () => now : now;
  const ownCustomer = (customer: Stripe.Customer) => {
    if (
      customer.metadata["userId"] !== input.userId ||
      customer.livemode !== (environment === "live")
    )
      throw new Error("Customer ownership mismatch");
  };
  const ownSession = (session: Stripe.Checkout.Session) => {
    const owner = typeof session.customer === "string" ? session.customer : session.customer?.id;
    if (
      owner !== attempt.stripe_customer_id ||
      session.metadata?.["userId"] !== input.userId ||
      session.metadata?.["checkout_attempt_id"] !== attempt.attempt_id ||
      session.return_url !== attempt.return_url ||
      session.mode !== "subscription" ||
      session.livemode !== (environment === "live")
    )
      throw new Error("Checkout ownership mismatch");
  };
  const mutate = async <T>(
    kind: "customer" | "checkout" | "expire",
    call: () => Promise<T>,
    commit: (result: T) => Promise<CheckoutAttempt>,
    target?: string,
  ) => {
    // The durable pin, not a local lease check, precedes every provider POST.
    attempt = await reservations.begin(attempt, kind, target);
    try {
      const result = await call();
      attempt = await commit(result);
      return result;
    } catch (error) {
      try {
        await reservations.uncertain(attempt);
      } catch {
        console.error("Checkout intent retained for reconciliation.");
      }
      throw error;
    }
  };
  const expire = (session: Stripe.Checkout.Session) => {
    ownSession(session);
    return mutate(
      "expire",
      () =>
        stripe.checkout.sessions.expire(
          session.id,
          {},
          { idempotencyKey: `focli:expire:${session.id}` },
        ),
      async (expired) => {
        if (expired.status !== "expired") throw processing();
        return reservations.finishExpiry(attempt);
      },
      session.id,
    );
  };
  try {
    if (attempt.environment !== environment || attempt.user_id !== input.userId)
      throw new Error("Checkout configuration changed");
    if (attempt.provider_operation === "expire") {
      if (!attempt.provider_target || attempt.provider_target !== attempt.stripe_session_id)
        throw processing();
      const pending = await stripe.checkout.sessions.retrieve(attempt.provider_target);
      ownSession(pending);
      if (pending.status === "expired") {
        await mutate(
          "expire",
          async () => pending,
          () => reservations.finishExpiry(attempt),
          pending.id,
        );
      } else if (pending.status === "open") await expire(pending);
      else throw processing();
    }
    for (let pass = 0; pass < 2; pass += 1) {
      // Stripe can prune idempotency keys after 24h. An ambiguous old attempt
      // requires reconciliation, never a new create with a potentially pruned key.
      if (
        !attempt.stripe_session_id &&
        (!Number.isFinite(Date.parse(attempt.started_at)) ||
          // JSON/JS millisecond precision can lag the database clock slightly.
          // begin_* still rejects future timestamps using the database clock.
          timestamp() + 5_000 < Date.parse(attempt.started_at) ||
          timestamp() - Date.parse(attempt.started_at) >= 20 * 60 * 60 * 1000)
      ) {
        throw new CheckoutUnavailable(
          "Um checkout anterior precisa ser verificado. Entre em contato com o suporte antes de tentar novamente.",
        );
      }
      if (!attempt.stripe_customer_id) {
        const found =
          attempt.provider_operation === "customer"
            ? { data: [] }
            : await stripe.customers.search({
                query: `metadata['userId']:'${input.userId}'`,
                limit: 2,
              });
        if (("has_more" in found && found.has_more) || found.data.length > 1) throw processing();
        const existing = found.data[0];
        if (existing) {
          ownCustomer(existing);
          attempt = await reservations.save(attempt, { customerId: existing.id });
        } else
          await mutate(
            "customer",
            () =>
              stripe.customers.create(
                {
                  ...(attempt.customer_email ? { email: attempt.customer_email } : {}),
                  metadata: { userId: input.userId },
                },
                { idempotencyKey: `focli:customer:${attempt.attempt_id}` },
              ),
            (customer) => {
              ownCustomer(customer);
              return reservations.save(attempt, { customerId: customer.id });
            },
          );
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
        // Recover only this attempt. Unknown sessions require reconciliation;
        // a stale listing must never expire a successor's session.
        const open = await stripe.checkout.sessions.list({
          customer: customerId,
          status: "open",
          limit: 100,
        });
        if (open.has_more) throw processing();
        const matches = open.data.filter(
          (s) =>
            s.metadata?.["checkout_attempt_id"] === attempt!.attempt_id &&
            s.metadata?.["userId"] === input.userId,
        );
        const recovered = matches[0];
        if (
          matches.length > 1 ||
          open.data.some((s) => s.mode === "subscription" && s.id !== recovered?.id)
        )
          throw processing();
        session = await mutate(
          "checkout",
          async () =>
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
            )),
          async (created) => {
            ownSession(created);
            return reservations.save(attempt, { sessionId: created.id });
          },
        );
        // Idempotent POST responses are cached snapshots. Re-read before reuse
        // so a completed/expired session is never treated as still payable.
        session = await stripe.checkout.sessions.retrieve(session.id);
      }
      ownSession(session);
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
        // No publication from an obsolete generation after a slow read.
        attempt = await reservations.save(attempt, {});
        return { clientSecret: session.client_secret };
      }
      if (session.status === "open") {
        session = await expire(session);
      }
      if (session.status !== "expired") throw processing();
      attempt = await reservations.rotate(attempt, input);
    }
    throw processing();
  } finally {
    try {
      await reservations.release(attempt);
    } catch {
      console.error("Checkout reservation not released; reconciliation may be required.");
    }
  }
}
