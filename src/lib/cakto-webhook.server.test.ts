import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCaktoConfig, getCaktoWebhookConfig } from "./cakto-config.server";
import { createCaktoCheckoutLink, handleCaktoWebhook } from "./cakto-webhook.server";

const secret = "synthetic-cakto-webhook-secret-for-tests";
const timestamp = "1794567600";
const paidAt = new Date(Number(timestamp) * 1000 - 1000).toISOString();
const createdAt = "2026-11-08T09:00:00.000000-03:00";
const callback = "7a8ccb83-8156-4118-aaf8-a17ec06d5cd6";
const product = { id: "167fe10c-853d-45c9-8542-72b83e357e9c" };
const endpoint = "https://example.test/api/public/payments/cakto-webhook";

function order(offer = "di9bggj") {
  return {
    id: "order-synthetic-01",
    product,
    offer: { id: offer },
    status: "paid",
    currency: "BRL",
    amount: 49.9,
    subscription: { id: "subscription-synthetic-01" },
    subscription_period: 1,
    callback,
    createdAt,
    paidAt,
    customer: { email: "wrong-owner@example.test", docNumber: "synthetic-do-not-store" },
  };
}

function body(event = "purchase_approved", data: unknown = order()) {
  return JSON.stringify({ secret, event, data });
}

function request(
  payload: string,
  options: { signedBody?: string; sentAt?: string; signedWith?: string } = {},
) {
  const sentAt = options.sentAt ?? timestamp;
  const signature = createHmac("sha256", options.signedWith ?? secret)
    .update(sentAt + ".")
    .update(options.signedBody ?? payload)
    .digest("hex");
  return new Request(endpoint, {
    method: "POST",
    body: payload,
    headers: { "X-Cakto-Signature": `v1=${signature}`, "X-Cakto-Timestamp": sentAt },
  });
}

describe("Cakto purchase and lifecycle verification", () => {
  beforeEach(() => {
    vi.stubEnv("CAKTO_WEBHOOK_SECRET", secret);
    vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "false");
    vi.spyOn(Date, "now").mockReturnValue(Number(timestamp) * 1000);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("accepts a signed delayed approval and forwards only the ownership and payment metadata", async () => {
    const apply = vi.fn().mockResolvedValue("applied");
    expect((await handleCaktoWebhook(request(body()), apply)).status).toBe(204);
    expect(apply).toHaveBeenCalledExactlyOnceWith(
      {
        productId: product.id,
        offerId: "di9bggj",
        orderId: "order-synthetic-01",
        subscriptionId: "subscription-synthetic-01",
        period: 1,
        state: "paid",
        callback,
        orderCreatedAt: createdAt,
        eventAt: paidAt,
      },
      90,
    );
  });

  it("maps approved monthly, quarterly, and annual offers in batch deliveries", async () => {
    const apply = vi.fn().mockResolvedValue("applied");
    const orders = [order("abo6oay"), order("di9bggj"), order("6teukap")].map((row, index) => ({
      ...row,
      id: `order-synthetic-0${index}`,
      subscription_period: null,
      callback: null,
    }));
    expect(
      (await handleCaktoWebhook(request(body("subscription_renewed", orders)), apply)).status,
    ).toBe(204);
    expect(
      apply.mock.calls.map(([notice, days]) => [
        notice.offerId,
        notice.period,
        notice.callback,
        days,
      ]),
    ).toEqual([
      ["abo6oay", null, null, 30],
      ["di9bggj", null, null, 90],
      ["6teukap", null, null, 365],
    ]);
  });

  it("rejects tampering, an invalid signature, and stale or future timestamps before processing", async () => {
    const apply = vi.fn();
    const payload = body();
    for (const delivery of [
      request(payload + " ", { signedBody: payload }),
      request(payload, { signedWith: "wrong-secret" }),
      request(payload, { sentAt: String(Number(timestamp) - 301) }),
      request(payload, { sentAt: String(Number(timestamp) + 301) }),
      new Request(endpoint, { method: "POST", body: payload }),
    ])
      expect((await handleCaktoWebhook(delivery, apply)).status).toBe(401);
    expect(apply).not.toHaveBeenCalled();
  });

  it("does not grant paid access for unrelated offers, currencies or unpaid purchases", async () => {
    const apply = vi.fn();
    expect(
      (await handleCaktoWebhook(request(body("purchase_approved", order("unmapped-offer"))), apply))
        .status,
    ).toBe(204);
    expect(
      (
        await handleCaktoWebhook(
          request(
            body("purchase_approved", {
              ...order(),
              product: { id: "548b3795-7494-49c6-b313-9bf07647aaa1" },
            }),
          ),
          apply,
        )
      ).status,
    ).toBe(204);
    for (const fields of [
      { currency: "USD" },
      { status: "waiting_payment" },
      { amount: 0 },
      { paidAt: null },
    ]) {
      expect(
        (
          await handleCaktoWebhook(
            request(body("purchase_approved", { ...order(), ...fields })),
            apply,
          )
        ).status,
      ).toBe(422);
    }
    expect(apply).not.toHaveBeenCalled();
  });

  it("revokes only after confirmed refund or dispute, and keeps the paid term on cancellation", async () => {
    const apply = vi.fn().mockResolvedValue("applied");
    for (const event of [
      "subscription_canceled",
      "refund_requested",
      "subscription_renewal_refused",
    ]) {
      expect((await handleCaktoWebhook(request(body(event)), apply)).status).toBe(204);
    }
    expect(apply).not.toHaveBeenCalled();
    const refund = { ...order(), status: "refunded", refundedAt: paidAt };
    const dispute = { ...order(), status: "prechargeback", chargedbackAt: null, amount: null };
    expect((await handleCaktoWebhook(request(body("refund", refund)), apply)).status).toBe(204);
    expect((await handleCaktoWebhook(request(body("chargeback", dispute)), apply)).status).toBe(
      204,
    );
    expect(apply.mock.calls.map(([notice]) => [notice.state, notice.eventAt])).toEqual([
      ["refunded", paidAt],
      ["chargedback", new Date(Number(timestamp) * 1000).toISOString()],
    ]);
  });

  it("acknowledges only durable outcomes and omits sensitive information from failure logs", async () => {
    const apply = vi
      .fn()
      .mockRejectedValueOnce(new Error(secret))
      .mockResolvedValueOnce("pending_binding")
      .mockResolvedValueOnce("duplicate");
    expect((await handleCaktoWebhook(request(body()), apply)).status).toBe(503);
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      "Cakto webhook: order persistence failed",
    );
    expect((await handleCaktoWebhook(request(body()), apply)).status).toBe(204);
    expect((await handleCaktoWebhook(request(body()), apply)).status).toBe(204);
  });

  it("rejects oversized and malformed signed deliveries without writing data", async () => {
    const apply = vi.fn();
    expect((await handleCaktoWebhook(request(" ".repeat(256 * 1024 + 1)), apply)).status).toBe(413);
    expect((await handleCaktoWebhook(request("{"), apply)).status).toBe(422);
    expect(apply).not.toHaveBeenCalled();
  });

  it("gates new checkout separately from receiving payments and rejects unsafe redirect targets", async () => {
    expect(getCaktoConfig()).toBeNull();
    expect(getCaktoWebhookConfig()).toMatchObject({ productId: product.id });
    vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "true");
    const checkout = getCaktoConfig()!.offers[1]!.checkout;
    expect(createCaktoCheckoutLink(checkout, callback)).toBe(`${checkout}?callback=${callback}`);
    expect(() =>
      createCaktoCheckoutLink("https://pay.cakto.com.br.example.test/di9bggj", callback),
    ).toThrow();
    expect(() => createCaktoCheckoutLink(checkout, "wrong-owner@example.test")).toThrow();
    vi.stubEnv("CAKTO_WEBHOOK_SECRET", "");
    expect(getCaktoConfig()).toBeNull();
    expect((await handleCaktoWebhook(request(body()), vi.fn())).status).toBe(503);
  });
});
