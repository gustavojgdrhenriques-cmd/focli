import type Stripe from "stripe";
import { prepareCheckout } from "@/lib/checkout.server";
import type {
  AttemptInput,
  CheckoutAttempt,
  CheckoutReservations,
} from "@/lib/checkout-reservation.server";

export const USER = "11111111-1111-4111-8111-111111111111";
export const OTHER = "22222222-2222-4222-8222-222222222222";
export const LEASE = 120_000;
type Kind = "customer" | "checkout" | "expire";
type Attempt = CheckoutAttempt;
type Backend = CheckoutReservations & {
  begin(a: Attempt, kind: Kind, target?: string): Promise<Attempt>;
  uncertain(a: Attempt): Promise<void>;
  finishExpiry(a: Attempt): Promise<Attempt>;
};
type Row = Omit<Attempt, "lease_token"> & { lease_token: string | null; until: number };
export type Gate = { entered: Promise<void>; resume(): void };
export function payHarness() {
  let time = Date.parse("2026-10-20T12:00:00Z");
  let sequence = 1;
  const uuid = () => `33333333-3333-4333-8333-${String(sequence++).padStart(12, "0")}`;
  const rows = new Map<string, Row>();
  const sessions = new Map<string, Stripe.Checkout.Session>();
  const keys = new Map<string, { params: string; session: Stripe.Checkout.Session }>();
  const gates = new Map<string, { enter(): void; wait: Promise<void> }[]>();
  const failures = new Set<string>();
  const events: { worker: string; call: string; id?: string; key?: string }[] = [];
  const configs = {
    sessionPages: false,
    subscriptionPages: false,
    subscriptionStatus: "",
    failUncertain: false,
    hideSessions: false,
    emptyCustomerSearch: false,
    badCustomer: false,
    duplicateCustomers: false,
  };
  const customerKeys = new Map<
    string,
    { params: string; customer: { id: string; metadata: { userId: string }; livemode: boolean } }
  >();
  const keyFor = (user: string, env: string) => `${env}:${user}`;
  const input = (
    user = USER,
    price: AttemptInput["priceId"] = "premium_monthly",
  ): AttemptInput => ({
    userId: user,
    priceId: price,
    returnUrl: "https://app.example.invalid/premium?checkout=ok",
    email: `${user}@example.invalid`,
  });
  const row = (user = USER, env: "sandbox" | "live" = "sandbox") => {
    const key = keyFor(user, env);
    if (!rows.has(key))
      rows.set(key, {
        user_id: user,
        environment: env,
        attempt_id: uuid(),
        lease_token: null,
        price_id: "premium_monthly",
        return_url: input(user).returnUrl,
        customer_email: input(user).email,
        stripe_customer_id: `synthetic_customer_${env}_${user}`,
        stripe_price_id: `synthetic_price_${env}_premium_monthly`,
        stripe_session_id: null,
        started_at: new Date(time).toISOString(),
        until: 0,
        provider_operation: null,
        provider_state: null,
        provider_target: null,
      });
    return rows.get(key)!;
  };
  const barrier = async (name: string) => {
    const gate = gates.get(name)?.shift();
    if (gate) {
      gate.enter();
      await gate.wait;
    }
    if (failures.delete(name)) throw new Error(`synthetic failure ${name}`);
  };
  const block = (name: string): Gate => {
    let enter!: () => void;
    let resume!: () => void;
    const entered = new Promise<void>((resolve) => {
      enter = resolve;
    });
    const wait = new Promise<void>((resolve) => {
      resume = resolve;
    });
    const list = gates.get(name) ?? [];
    list.push({ enter, wait });
    gates.set(name, list);
    return { entered, resume };
  };
  const copy = (r: Row) => structuredClone(r) as Attempt;
  const verify = (a: Attempt, env: "sandbox" | "live", requireLease = true) => {
    const r = row(a.user_id, env);
    if (
      a.environment !== env ||
      a.attempt_id !== r.attempt_id ||
      !r.lease_token ||
      a.lease_token !== r.lease_token ||
      (requireLease && r.until <= time)
    )
      throw new Error("stale lease");
    return r;
  };
  const clear = (r: Row) => {
    r.provider_operation = null;
    r.provider_state = null;
    r.provider_target = null;
    r.until = time + LEASE;
  };
  const backend = (env: "sandbox" | "live" = "sandbox"): Backend => ({
    async claim(i) {
      const r = row(i.userId, env);
      if (r.provider_state === "inflight")
        throw new Error("reconciliation required: operation inflight");
      if (r.until > time) return null;
      r.lease_token = uuid();
      r.until = time + LEASE;
      return copy(r);
    },
    async save(a, fields) {
      await barrier("save:before");
      const r = verify(a, env, !row(a.user_id, env).provider_operation);
      if (
        r.provider_operation &&
        (r.provider_state !== "inflight" ||
          (r.provider_operation === "customer"
            ? !fields.customerId || fields.priceId != null || fields.sessionId != null
            : r.provider_operation === "checkout"
              ? !fields.sessionId || fields.priceId != null || fields.customerId != null
              : true))
      )
        throw new Error("pending operation");
      if (fields.customerId != null) r.stripe_customer_id = fields.customerId;
      if (fields.priceId != null) r.stripe_price_id = fields.priceId;
      if (fields.sessionId != null) r.stripe_session_id = fields.sessionId;
      if (r.provider_operation) clear(r);
      return copy(r);
    },
    async rotate(a, i) {
      const r = verify(a, env);
      if (r.provider_operation) throw new Error("pending operation");
      if (!r.stripe_session_id) throw new Error("Unresolved checkout");
      Object.assign(r, {
        attempt_id: uuid(),
        price_id: i.priceId,
        return_url: i.returnUrl,
        stripe_price_id: null,
        stripe_session_id: null,
        started_at: new Date(time).toISOString(),
        until: time + LEASE,
      });
      return copy(r);
    },
    async release(a) {
      const r = verify(a, env, false);
      if (r.provider_state === "inflight") throw new Error("pending operation");
      r.lease_token = null;
      r.until = 0;
    },
    async begin(a, kind, target) {
      const r = verify(a, env);
      if (
        r.provider_operation &&
        (r.provider_state !== "uncertain" ||
          r.provider_operation !== kind ||
          (r.provider_target ?? null) !== (target ?? null))
      )
        throw new Error("pending operation");
      if (
        kind !== "expire" &&
        (Date.parse(r.started_at) > time || time - Date.parse(r.started_at) >= 20 * 3600_000)
      )
        throw new Error("reconciliation required: old attempt");
      if (kind === "expire" && target !== r.stripe_session_id)
        throw new Error("wrong expiry target");
      r.provider_operation = kind;
      r.provider_state = "inflight";
      r.provider_target = target ?? null;
      await barrier("begin:after");
      return copy(r);
    },
    async uncertain(a) {
      if (configs.failUncertain) throw new Error("database unavailable");
      const r = verify(a, env, false);
      if (r.provider_operation) r.provider_state = "uncertain";
    },
    async finishExpiry(a) {
      const r = verify(a, env, false);
      if (r.provider_operation !== "expire" || r.provider_state !== "inflight")
        throw new Error("wrong operation");
      clear(r);
      return copy(r);
    },
  });
  const transport = (worker: string, env: "sandbox" | "live") => {
    const event = (call: string, id?: string, key?: string) =>
      events.push({ worker, call, ...(id ? { id } : {}), ...(key ? { key } : {}) });
    return {
      customers: {
        search: async (params: { query: string }) => {
          const user = params.query.split(":'")[1]?.slice(0, -1) ?? USER;
          const customer = {
            id: `synthetic_customer_${env}_${user}`,
            metadata: { userId: configs.badCustomer ? OTHER : user },
            livemode: env === "live",
          };
          return {
            data: configs.emptyCustomerSearch
              ? []
              : configs.duplicateCustomers
                ? [customer, { ...customer, id: "second_customer" }]
                : [customer],
            has_more: false,
          };
        },
        create: async (
          params: { metadata: { userId: string }; email?: string },
          options: Stripe.RequestOptions,
        ) => {
          event("customer.create", undefined, options.idempotencyKey);
          await barrier("customer:before");
          const customer = {
            id: `synthetic_customer_${env}_${params.metadata.userId}`,
            metadata: params.metadata,
            livemode: env === "live",
          };
          const key = `${env}:${options.idempotencyKey}`;
          const previous = customerKeys.get(key);
          if (previous && previous.params !== JSON.stringify(params))
            throw new Error("customer idempotency parameter mismatch");
          if (!previous)
            customerKeys.set(key, {
              params: JSON.stringify(params),
              customer: structuredClone(customer),
            });
          await barrier("customer:after");
          return structuredClone(customerKeys.get(key)!.customer);
        },
      },
      subscriptions: {
        list: async () => ({
          data: configs.subscriptionStatus ? [{ status: configs.subscriptionStatus }] : [],
          has_more: configs.subscriptionPages,
        }),
        retrieve: async () => ({
          status: configs.subscriptionStatus || "canceled",
          metadata: { userId: USER },
          customer: `synthetic_customer_${env}_${USER}`,
        }),
      },
      prices: {
        list: async (p: { lookup_keys: string[] }) => ({
          data: [{ id: `synthetic_price_${env}_${p.lookup_keys[0]}`, livemode: env === "live" }],
        }),
      },
      checkout: {
        sessions: {
          list: async (p: { customer: string; status?: string }) => {
            event("list");
            await barrier("list:before");
            const data = configs.hideSessions
              ? []
              : [...sessions.values()].filter(
                  (s) =>
                    s.customer === p.customer &&
                    s.livemode === (env === "live") &&
                    (!p.status || s.status === p.status),
                );
            await barrier("list:after");
            return { data: structuredClone(data), has_more: configs.sessionPages };
          },
          create: async (
            params: Stripe.Checkout.SessionCreateParams,
            options: Stripe.RequestOptions,
          ) => {
            event("create", undefined, options.idempotencyKey);
            await barrier("create:before");
            const key = `${env}:${options.idempotencyKey}`;
            const previous = keys.get(key);
            if (previous && previous.params !== JSON.stringify(params))
              throw new Error("idempotency parameter mismatch");
            if (!previous) {
              const session = {
                id: `synthetic_session_${sequence++}`,
                customer: params.customer,
                return_url: params.return_url,
                metadata: params.metadata,
                livemode: env === "live",
                status: "open",
                mode: "subscription",
                client_secret: `synthetic_secret_${sequence}`,
              } as Stripe.Checkout.Session;
              sessions.set(session.id, session);
              keys.set(key, { params: JSON.stringify(params), session: structuredClone(session) });
            }
            const response = structuredClone(keys.get(key)!.session);
            await barrier("create:after");
            return response;
          },
          retrieve: async (id: string) => {
            event("retrieve", id);
            await barrier("retrieve:before");
            return structuredClone(sessions.get(id)!);
          },
          expire: async (id: string, _params: unknown, options: Stripe.RequestOptions) => {
            event("expire", id, options.idempotencyKey);
            await barrier("expire:before");
            const session = sessions.get(id)!;
            if (session.status === "complete") throw new Error("session completed concurrently");
            session.status = "expired";
            await barrier("expire:after");
            return structuredClone(session);
          },
        },
      },
    } as unknown as Stripe;
  };
  const run = (
    worker = "A",
    i = input(),
    env: "sandbox" | "live" = "sandbox",
    reservations = backend(env),
  ) => prepareCheckout(i, env, reservations, transport(worker, env), () => time);
  return {
    run,
    input,
    row,
    backend,
    transport,
    block,
    events,
    sessions,
    keys,
    customerKeys,
    configs,
    advance: (milliseconds: number) => {
      time += milliseconds;
    },
    now: () => time,
    fail: (name: string) => {
      failures.add(name);
    },
    session: () => sessions.get(row().stripe_session_id!)!,
  };
}
export const outcome = <T>(promise: Promise<T>) =>
  promise.then(
    (value) => ({ value, error: null }),
    (error) => ({ value: null, error: error as Error }),
  );
