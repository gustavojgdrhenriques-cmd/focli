// @vitest-environment node
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CaktoOrderNotice } from "@/lib/cakto-webhook.server";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc },
}));

import { notifyCaktoCheckoutCompleted } from "@/lib/ga4-measurement.server";
import { Route } from "@/routes/api/public/payments/cakto-webhook";

const secret = "synthetic-cakto-webhook-secret-for-tests";
const apiSecret = "synthetic-ga4-api-secret";
const measurementId = "G-DHFJY10C0W";
const timestamp = "1794567600";
const paidAt = new Date(Number(timestamp) * 1000 - 1000).toISOString();
const createdAt = "2026-11-08T09:00:00.000000-03:00";
const callback = "7a8ccb83-8156-4118-aaf8-a17ec06d5cd6";
const userId = "11111111-1111-4111-8111-111111111111";
const clientId = "1234567890.9876543210";
const product = { id: "167fe10c-853d-45c9-8542-72b83e357e9c" };

function answered<T>(data: T, error: { message: string } | null = null) {
  const result = Promise.resolve({ data, error });
  return Object.assign(result, { abortSignal: () => result });
}

function notice(overrides: Partial<CaktoOrderNotice> = {}): CaktoOrderNotice {
  return {
    productId: product.id,
    offerId: "di9bggj",
    orderId: "order-synthetic-01",
    subscriptionId: "subscription-synthetic-01",
    period: 1,
    state: "paid",
    callback,
    orderCreatedAt: createdAt,
    eventAt: paidAt,
    ...overrides,
  };
}

function context(overrides: Record<string, unknown> = {}) {
  return { clientId, plan: "premium_quarterly", userId, ...overrides };
}

function signedRequest() {
  const payload = JSON.stringify({
    secret,
    event: "purchase_approved",
    data: {
      id: "order-synthetic-01",
      product,
      offer: { id: "di9bggj" },
      status: "paid",
      currency: "BRL",
      amount: 49.9,
      subscription: { id: "subscription-synthetic-01" },
      subscription_period: 1,
      callback,
      createdAt,
      paidAt,
    },
  });
  const signature = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  return new Request("https://example.test/api/public/payments/cakto-webhook", {
    method: "POST",
    body: payload,
    headers: { "X-Cakto-Signature": `v1=${signature}`, "X-Cakto-Timestamp": timestamp },
  });
}

async function postWebhook() {
  const handlers = Route.options.server?.handlers as
    { POST?: (ctx: { request: Request }) => Promise<Response> } | undefined;
  const post = handlers?.POST;
  if (!post) throw new Error("Cakto webhook POST handler is missing");
  return post({ request: signedRequest() });
}

describe("server checkout_completed", () => {
  beforeEach(() => {
    vi.stubEnv("GA4_MEASUREMENT_ID", measurementId);
    vi.stubEnv("GA4_API_SECRET", apiSecret);
    vi.stubEnv("GA4_DEBUG_MODE", "");
    vi.stubEnv("CAKTO_WEBHOOK_SECRET", secret);
    vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "false");
    vi.spyOn(Date, "now").mockReturnValue(Number(timestamp) * 1000);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("GA4 network is not used in tests");
      }),
    );
    rpc.mockClear();
    rpc.mockImplementation((name: string) => {
      if (name === "apply_cakto_order") return answered("applied");
      if (name === "ga4_checkout_context") return answered(context());
      return answered(null);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("posts one checkout_completed event for the first paid order", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [target, init] = fetchMock.mock.calls[0]!;
    const url = new URL(String(target));
    expect(`${url.origin}${url.pathname}`).toBe("https://www.google-analytics.com/mp/collect");
    expect(url.searchParams.get("measurement_id")).toBe(measurementId);
    expect(url.searchParams.get("api_secret")).toBe(apiSecret);
    expect(JSON.parse(String(init?.body))).toEqual({
      client_id: clientId,
      user_id: userId,
      timestamp_micros: Math.round(Date.parse(paidAt) * 1000),
      events: [
        {
          name: "checkout_completed",
          params: {
            provider: "cakto",
            plan: "premium_quarterly",
            engagement_time_msec: 1,
            transaction_id: "order-synthetic-01",
          },
        },
      ],
    });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("ga4_checkout_context", {
      p_environment: "live",
      p_order_id: "order-synthetic-01",
    });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(apiSecret);
  });

  it("adds debug_mode only when GA4_DEBUG_MODE is true", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("GA4_DEBUG_MODE", "true");
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    const debugParams = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)).events[0].params;
    expect(debugParams.debug_mode).toBe(1);
    expect(debugParams.transaction_id).toBe("order-synthetic-01");

    fetchMock.mockClear();
    vi.stubEnv("GA4_DEBUG_MODE", "1");
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    expect(
      JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)).events[0].params.debug_mode,
    ).toBeUndefined();
  });

  it("retries once on a network error or 5xx and not on a 4xx", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(notifyCaktoCheckoutCompleted(notice(), "applied")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockReset();
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(null, { status: 400 }));
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("does not send again when the webhook is redelivered", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    await notifyCaktoCheckoutCompleted(notice(), "duplicate");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it.each(["duplicate", "pending_binding", "ignored_stale"] as const)(
    "does not call GA4 when the stored outcome is %s",
    async (outcome) => {
      await notifyCaktoCheckoutCompleted(notice(), outcome);
      expect(fetch).not.toHaveBeenCalled();
      expect(rpc).not.toHaveBeenCalled();
    },
  );

  it("does not send a renewal or a refund", async () => {
    rpc.mockImplementation((name: string) =>
      name === "ga4_checkout_context" ? answered(null) : answered("applied"),
    );
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    await notifyCaktoCheckoutCompleted(notice({ state: "refunded" }), "applied");
    await notifyCaktoCheckoutCompleted(notice({ state: "chargedback" }), "applied");
    expect(fetch).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledOnce();
  });

  it("does not send without a client id or without the GA4 environment", async () => {
    rpc.mockImplementation(() => answered(context({ clientId: null })));
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    vi.stubEnv("GA4_API_SECRET", "");
    rpc.mockClear();
    await notifyCaktoCheckoutCompleted(notice(), "applied");
    expect(fetch).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("keeps the stored outcome when GA4 fails", async () => {
    await expect(notifyCaktoCheckoutCompleted(notice(), "applied")).resolves.toBeUndefined();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("nope", { status: 500 })),
    );
    await expect(notifyCaktoCheckoutCompleted(notice(), "applied")).resolves.toBeUndefined();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("still acknowledges the webhook when GA4 fails and does not change the order RPC", async () => {
    expect((await postWebhook()).status).toBe(204);
    expect(rpc).toHaveBeenCalledWith("apply_cakto_order", {
      p_environment: "live",
      p_product_id: product.id,
      p_offer_id: "di9bggj",
      p_subscription_id: "subscription-synthetic-01",
      p_order_id: "order-synthetic-01",
      p_subscription_period: 1,
      p_payment_state: "paid",
      p_order_created_at: createdAt,
      p_event_at: paidAt,
      p_callback: callback,
      p_paid_from: paidAt,
      p_paid_until: new Date(Date.parse(paidAt) + 90 * 86_400_000).toISOString(),
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not send when a redelivered webhook is acknowledged", async () => {
    rpc.mockImplementation((name: string) =>
      answered(name === "apply_cakto_order" ? "duplicate" : context()),
    );
    expect((await postWebhook()).status).toBe(204);
    expect(fetch).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc.mock.calls[0]?.[0]).toBe("apply_cakto_order");
  });

  it("keeps the migration additive", () => {
    const sql = readFileSync(
      "supabase/migrations/20261209194500_ga4_cakto_checkout_client.sql",
      "utf8",
    );
    expect(sql).toContain("ADD COLUMN ga_client_id");
    expect(sql).toContain("attach_ga_client");
    expect(sql).toContain("ga4_checkout_context");
    expect(sql).not.toContain("apply_cakto_order");
    expect(sql).not.toContain("reserve_cakto_checkout");
  });
});
