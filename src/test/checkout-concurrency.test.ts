// @vitest-environment node
import type Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
import { prepareCheckout } from "@/lib/checkout.server";
import type {
  AttemptInput,
  CheckoutAttempt,
  CheckoutReservations,
} from "@/lib/checkout-reservation.server";
const now = Date.parse("2026-10-18T12:00:00Z");
const input = {
  userId: "11111111-1111-4111-8111-111111111111",
  priceId: "premium_monthly" as const,
  returnUrl: "https://focli.com.br/premium?checkout=ok",
  email: "synthetic@example.invalid",
};
function harness() {
  let count = 1;
  let held = false;
  const uuid = () => `33333333-3333-4333-8333-${String(count++).padStart(12, "0")}`;
  let row: CheckoutAttempt = {
    user_id: input.userId,
    environment: "sandbox",
    attempt_id: uuid(),
    lease_token: uuid(),
    price_id: input.priceId,
    return_url: input.returnUrl,
    customer_email: input.email,
    stripe_customer_id: null,
    stripe_price_id: null,
    stripe_session_id: null,
    started_at: new Date(now).toISOString(),
  };
  const copy = () => structuredClone(row);
  const verify = (a: CheckoutAttempt) => {
    if (a.attempt_id !== row.attempt_id || a.lease_token !== row.lease_token)
      throw new Error("stale lease");
  };
  const reservations: CheckoutReservations = {
    claim: vi.fn(async () => {
      if (held) return null;
      held = true;
      row.lease_token = uuid();
      return copy();
    }),
    save: vi.fn(async (a, fields) => {
      verify(a);
      if (fields.customerId) row.stripe_customer_id = fields.customerId;
      if (fields.priceId) row.stripe_price_id = fields.priceId;
      if (fields.sessionId) row.stripe_session_id = fields.sessionId;
      if (row.provider_operation) {
        row.provider_operation = null;
        row.provider_state = null;
        row.provider_target = null;
      }
      return copy();
    }),
    rotate: vi.fn(async (a, next) => {
      verify(a);
      row = {
        ...row,
        attempt_id: uuid(),
        price_id: next.priceId,
        return_url: next.returnUrl,
        stripe_price_id: null,
        stripe_session_id: null,
        started_at: new Date(now).toISOString(),
      };
      return copy();
    }),
    release: vi.fn(async (a) => {
      verify(a);
      if (row.provider_state === "inflight") throw new Error("reconciliation required");
      held = false;
    }),
    begin: vi.fn(async (a, kind, target) => {
      verify(a);
      if (
        row.provider_operation &&
        (row.provider_state !== "uncertain" ||
          row.provider_operation !== kind ||
          (row.provider_target ?? null) !== (target ?? null))
      )
        throw new Error("pending operation");
      row.provider_operation = kind;
      row.provider_state = "inflight";
      row.provider_target = target ?? null;
      return copy();
    }),
    uncertain: vi.fn(async (a) => {
      verify(a);
      if (row.provider_operation) row.provider_state = "uncertain";
    }),
    finishExpiry: vi.fn(async (a) => {
      verify(a);
      row.provider_operation = null;
      row.provider_state = null;
      row.provider_target = null;
      return copy();
    }),
  };
  const sessions = new Map<string, Stripe.Checkout.Session>();
  const keys = new Map<string, Stripe.Checkout.Session>();
  const customer = {
    id: "synthetic_customer",
    metadata: { userId: input.userId },
    livemode: false,
  };
  const stripe = {
    customers: { search: vi.fn(async () => ({ data: [] })), create: vi.fn(async () => customer) },
    subscriptions: {
      list: vi.fn(async () => ({ data: [], has_more: false })),
      retrieve: vi.fn(async () => ({
        status: "canceled",
        metadata: { userId: input.userId },
        customer: "synthetic_customer",
      })),
    },
    prices: {
      list: vi.fn(async (p: { lookup_keys: string[] }) => ({
        data: [{ id: `price_${p.lookup_keys[0]}`, livemode: false }],
      })),
    },
    checkout: {
      sessions: {
        list: vi.fn(async () => ({
          data: [...sessions.values()].filter((s) => s.status === "open"),
          has_more: false,
        })),
        create: vi.fn(
          async (params: Stripe.Checkout.SessionCreateParams, options: Stripe.RequestOptions) => {
            const key = options.idempotencyKey!;
            if (keys.has(key)) return keys.get(key)!;
            const s = {
              id: `synthetic_session_${keys.size}`,
              client_secret: `synthetic_secret_${keys.size}`,
              customer: params.customer,
              metadata: params.metadata,
              return_url: params.return_url,
              livemode: false,
              status: "open",
              mode: "subscription",
            } as Stripe.Checkout.Session;
            keys.set(key, s);
            sessions.set(s.id, s);
            return s;
          },
        ),
        retrieve: vi.fn(async (id: string) => sessions.get(id)!),
        expire: vi.fn(async (id: string) => {
          const s = sessions.get(id)!;
          s.status = "expired";
          return s;
        }),
      },
    },
  };
  const run = (next: AttemptInput = input) =>
    prepareCheckout(next, "sandbox", reservations, stripe as unknown as Stripe, now);
  return {
    run,
    stripe,
    reservations,
    sessions,
    keys,
    row: () => row,
    releaseLease: () => {
      held = false;
    },
  };
}
describe("durable reservation orchestration with a simulated Stripe transport", () => {
  it("only one of two concurrent requests enters provider creation", async () => {
    const h = harness();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    h.stripe.customers.create.mockImplementation(async () => {
      await gate;
      return { id: "synthetic_customer", metadata: { userId: input.userId }, livemode: false };
    });
    const first = h.run();
    await vi.waitFor(() => expect(h.stripe.customers.create).toHaveBeenCalledTimes(1));
    await expect(h.run()).rejects.toThrow("preparado");
    release();
    await first;
    expect(h.stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
    expect(h.keys.size).toBe(1);
  });
  it("reuses the same open checkout on retries without creating another session", async () => {
    const h = harness();
    const first = await h.run();
    expect(await h.run()).toEqual(first);
    expect(h.stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
    expect(h.stripe.customers.create).toHaveBeenCalledTimes(1);
  });
  it("retries an ambiguous create with exactly the persisted key and parameters", async () => {
    const h = harness();
    const original = h.stripe.checkout.sessions.create.getMockImplementation()!;
    let fail = true;
    h.stripe.checkout.sessions.create.mockImplementation(async (params, options) => {
      const s = await original(params, options);
      if (fail) {
        fail = false;
        throw new Error("network lost after provider committed");
      }
      return s;
    });
    h.stripe.checkout.sessions.list.mockResolvedValue({ data: [], has_more: false });
    await expect(h.run()).rejects.toThrow("network lost");
    await h.run();
    expect(h.stripe.checkout.sessions.create).toHaveBeenCalledTimes(2);
    expect(h.keys.size).toBe(1);
    expect(h.stripe.checkout.sessions.create.mock.calls[0]).toEqual(
      h.stripe.checkout.sessions.create.mock.calls[1],
    );
  });
  it("recovers a session when saving its provider ID fails", async () => {
    const h = harness();
    const save = h.reservations.save;
    let fail = true;
    h.reservations.save = async (a, fields) => {
      if (fields.sessionId && fail) {
        fail = false;
        throw new Error("database offline");
      }
      return save(a, fields);
    };
    await expect(h.run()).rejects.toThrow("database offline");
    await h.run();
    expect(h.keys.size).toBe(1);
    expect(h.stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
  });
  it("does not retry an unresolved attempt after Stripe key retention could expire", async () => {
    const h = harness();
    h.row().started_at = new Date(now - 25 * 60 * 60 * 1000).toISOString();
    await expect(h.run()).rejects.toThrow("verificado");
    expect(h.stripe.customers.create).not.toHaveBeenCalled();
    expect(h.stripe.checkout.sessions.create).not.toHaveBeenCalled();
  });
  it("expires the old open session before changing plan and uses a new key", async () => {
    const h = harness();
    await h.run();
    await h.run({ ...input, priceId: "premium_yearly" });
    expect(h.stripe.checkout.sessions.expire).toHaveBeenCalledTimes(1);
    expect(h.reservations.rotate).toHaveBeenCalledTimes(1);
    expect(h.keys.size).toBe(2);
    expect([...h.sessions.values()].filter((s) => s.status === "open")).toHaveLength(1);
  });
  it("blocks a completed checkout even before entitlement webhook arrives", async () => {
    const h = harness();
    await h.run();
    h.sessions.get(h.row().stripe_session_id!)!.status = "complete";
    await expect(h.run()).rejects.toThrow("processamento");
    expect(h.keys.size).toBe(1);
  });
  it("blocks when Stripe already has an active or pending subscription", async () => {
    const h = harness();
    h.stripe.subscriptions.list.mockResolvedValue({
      data: [{ status: "incomplete" }] as never[],
      has_more: false,
    });
    await expect(h.run()).rejects.toThrow("processamento");
    expect(h.stripe.checkout.sessions.create).not.toHaveBeenCalled();
  });
  it("allows resubscription only after the completed checkout subscription is terminal", async () => {
    const h = harness();
    await h.run();
    const session = h.sessions.get(h.row().stripe_session_id!)!;
    session.status = "complete";
    session.subscription = "synthetic_subscription";
    h.stripe.subscriptions.retrieve.mockResolvedValueOnce({
      status: "active",
      metadata: { userId: input.userId },
      customer: "synthetic_customer",
    });
    await expect(h.run()).rejects.toThrow("processamento");
    expect(h.keys.size).toBe(1);
    await h.run();
    expect(h.keys.size).toBe(2);
    expect(h.reservations.rotate).toHaveBeenCalledTimes(1);
  });
  it("fails closed on unavailable reservation, wrong environment, or failed expiry", async () => {
    const h = harness();
    h.reservations.claim = async () => {
      throw new Error("migration missing");
    };
    await expect(h.run()).rejects.toThrow("migration missing");
    expect(h.stripe.customers.create).not.toHaveBeenCalled();
    const wrong = harness();
    wrong.row().environment = "live";
    await expect(wrong.run()).rejects.toThrow("configuration");
    expect(wrong.stripe.customers.create).not.toHaveBeenCalled();
    const failed = harness();
    await failed.run();
    failed.stripe.checkout.sessions.expire.mockRejectedValue(
      new Error("session completed concurrently"),
    );
    await expect(failed.run({ ...input, priceId: "premium_yearly" })).rejects.toThrow(
      "concurrently",
    );
    expect(failed.keys.size).toBe(1);
    expect(failed.reservations.rotate).not.toHaveBeenCalled();
  });
});
