// @vitest-environment node
import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@/integrations/supabase/types";
import { checkoutReservations, type CheckoutAttempt } from "@/lib/checkout-reservation.server";

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc: (...args: unknown[]) => mock.rpc(...args) },
}));
const attempt: CheckoutAttempt = {
  user_id: "11111111-1111-4111-8111-111111111111",
  attempt_id: "22222222-2222-4222-8222-222222222222",
  lease_token: "33333333-3333-4333-8333-333333333333",
  environment: "sandbox",
  price_id: "premium_monthly",
  return_url: "https://app.example.invalid/premium",
  customer_email: null,
  stripe_customer_id: "synthetic_customer",
  stripe_price_id: "synthetic_price",
  stripe_session_id: "synthetic_session",
  started_at: "2026-10-19T12:00:00Z",
};
const input = {
  userId: attempt.user_id,
  priceId: attempt.price_id,
  returnUrl: attempt.return_url,
  email: null as string | null,
};
let bodies: Record<string, unknown>[];
let response: unknown;
beforeEach(() => {
  bodies = [];
  response = attempt;
  // Real SDK serialization; every request is intercepted before any network I/O.
  const client = createClient<Database>("https://database.example.invalid", "synthetic-test-only", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async (_url, init) => {
        bodies.push(JSON.parse(String(init?.body)));
        return new Response(JSON.stringify(response), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  });
  mock.rpc.mockReset().mockImplementation((name, args) => client.rpc(name, args));
});

describe("checkout reservation RPC wire contract", () => {
  it.each(["customer", "checkout", "expire"] as const)(
    "confirms a fenced begin_%s intent on the wire",
    async (kind) => {
      const target = kind === "expire" ? attempt.stripe_session_id! : undefined;
      response = {
        ...attempt,
        provider_operation: kind,
        provider_state: "inflight",
        provider_target: target ?? null,
      };
      expect((await checkoutReservations.begin(attempt, kind, target)).provider_operation).toBe(
        kind,
      );
      expect(bodies).toEqual([
        {
          p_action: `begin_${kind}`,
          p_user_id: attempt.user_id,
          p_attempt_id: attempt.attempt_id,
          p_lease_token: attempt.lease_token,
          ...(target ? { p_session_id: target } : {}),
        },
      ]);
    },
  );
  it("never accepts a legacy response without the durable intent confirmation", async () => {
    await expect(checkoutReservations.begin(attempt, "checkout")).rejects.toThrow("not confirmed");
  });
  it("reports a pinned crashed operation as explicit reconciliation rather than ordinary busy", async () => {
    response = { busy: true, reconciliation_required: true };
    await expect(checkoutReservations.claim(input)).rejects.toThrow("reconciliação");
  });
  it("sends fenced uncertainty and the exact expiry target without changing optional RPC fields", async () => {
    await checkoutReservations.uncertain(attempt);
    await checkoutReservations.finishExpiry({ ...attempt, provider_target: "synthetic_session" });
    expect(
      bodies.map((body) => [body["p_action"], body["p_attempt_id"], body["p_lease_token"]]),
    ).toEqual([
      ["uncertain", attempt.attempt_id, attempt.lease_token],
      ["finish_expire", attempt.attempt_id, attempt.lease_token],
    ]);
    expect(bodies[1]).toHaveProperty("p_session_id", "synthetic_session");
    expect(bodies[0]).not.toHaveProperty("p_session_id");
  });
  it("omits absent claim email so SQL DEFAULT NULL applies", async () => {
    expect(await checkoutReservations.claim(input)).toEqual(attempt);
    expect(bodies).toEqual([
      {
        p_action: "claim",
        p_user_id: input.userId,
        p_price_id: input.priceId,
        p_return_url: input.returnUrl,
      },
    ]);
  });

  it.each(["synthetic@example.invalid", ""])(
    "preserves provided email %j without truthiness coercion",
    async (email) => {
      await checkoutReservations.claim({ ...input, email });
      expect(bodies[0]).toHaveProperty("p_email", email);
    },
  );

  it("omits absent save fields instead of serializing null, preserving SQL coalesce", async () => {
    expect(await checkoutReservations.save(attempt, {})).toEqual(attempt);
    expect(bodies).toEqual([
      {
        p_action: "save",
        p_user_id: attempt.user_id,
        p_attempt_id: attempt.attempt_id,
        p_lease_token: attempt.lease_token,
      },
    ]);
  });

  it.each([
    [{ customerId: "next_customer" }, { p_customer_id: "next_customer" }],
    [{ priceId: "next_price" }, { p_stripe_price_id: "next_price" }],
    [{ sessionId: "next_session" }, { p_session_id: "next_session" }],
    [
      { customerId: "", priceId: "", sessionId: "" },
      { p_customer_id: "", p_stripe_price_id: "", p_session_id: "" },
    ],
  ])("preserves supplied save values and fencing identifiers (%j)", async (fields, expected) => {
    await checkoutReservations.save(attempt, fields);
    expect(bodies).toEqual([
      {
        p_action: "save",
        p_user_id: attempt.user_id,
        p_attempt_id: attempt.attempt_id,
        p_lease_token: attempt.lease_token,
        ...expected,
      },
    ]);
  });
});

describe("recovery: preserve Lovable optional RPC semantics", () => {
  it.each([null, "", "legitimate@example.invalid"])(
    "matches the external email fix on the actual SDK wire for %j",
    async (email) => {
      await checkoutReservations.claim({ ...input, email });
      // 698be7a normalized null to undefined. JSON omits undefined; it must
      // still transmit an explicitly supplied empty string.
      const externalBody = {
        p_action: "claim",
        p_user_id: input.userId,
        p_price_id: input.priceId,
        p_return_url: input.returnUrl,
        p_email: email ?? undefined,
      };
      expect(bodies).toEqual([JSON.parse(JSON.stringify(externalBody))]);
    },
  );

  it.each([
    {},
    { customerId: "", priceId: "persisted_price" },
    { customerId: "persisted_customer", sessionId: "" },
  ])("matches the three external optional save fields on the SDK wire (%j)", async (fields) => {
    await checkoutReservations.save(attempt, fields);
    const externalBody = {
      p_action: "save",
      p_user_id: attempt.user_id,
      p_attempt_id: attempt.attempt_id,
      p_lease_token: attempt.lease_token,
      p_customer_id: fields.customerId,
      p_stripe_price_id: fields.priceId,
      p_session_id: fields.sessionId,
    };
    expect(bodies).toEqual([JSON.parse(JSON.stringify(externalBody))]);
  });
});
