import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getCaktoWebhookConfig } from "./cakto-config.server";

const MAX_DELIVERY_BYTES = 256 * 1024;
const TOLERANCE_SECONDS = 300;
const offerId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const providerId = z.string().regex(/^[A-Za-z0-9_-]{1,255}$/);
const at = z.iso.datetime({ offset: true }).refine((date) => Number.isFinite(Date.parse(date)));
const maybeAt = at.nullish();
const delivery = z.object({
  secret: z.string().max(256),
  event: z.string().max(64),
  data: z.unknown(),
});
const identity = z.object({
  product: z.object({ id: z.uuid() }),
  offer: z.object({ id: offerId }).nullish(),
});
const order = identity.extend({
  id: providerId,
  status: z.string().max(32),
  currency: z.literal("BRL"),
  amount: z.number().nonnegative().nullish(),
  subscription: z.object({ id: providerId }),
  subscription_period: z.number().int().min(0).max(2147483647).nullish(),
  callback: z
    .string()
    .regex(/^[A-Za-z0-9._~-]{1,255}$/)
    .nullish(),
  createdAt: at,
  paidAt: maybeAt,
  refundedAt: maybeAt,
  chargedbackAt: maybeAt,
});

const EVENTS = {
  purchase_approved: "paid",
  subscription_renewed: "paid",
  refund: "refunded",
  chargeback: "chargedback",
} as const;
type PaymentState = (typeof EVENTS)[keyof typeof EVENTS];
export type CaktoOrderNotice = {
  productId: string;
  offerId: string;
  orderId: string;
  subscriptionId: string;
  period: number | null;
  state: PaymentState;
  callback: string | null;
  orderCreatedAt: string;
  eventAt: string;
};

type Accepted =
  { valid: true; orders: CaktoOrderNotice[] } | { valid: false; reason: "signature" | "payload" };

/** Verifies the exact request bytes before decoding or using any field. */
export function parseCaktoDelivery({
  body,
  signature,
  timestamp,
  secret,
  productId,
  allowedOfferIds,
  nowSeconds = Math.floor(Date.now() / 1000),
}: {
  body: Uint8Array;
  signature: string | null;
  timestamp: string | null;
  secret: string;
  productId: string;
  allowedOfferIds: ReadonlySet<string>;
  nowSeconds?: number;
}): Accepted {
  if (
    body.byteLength > MAX_DELIVERY_BYTES ||
    !secret ||
    !signature ||
    !/^v1=[0-9a-f]{64}$/i.test(signature) ||
    !timestamp ||
    !/^\d{10}$/.test(timestamp) ||
    !Number.isFinite(nowSeconds) ||
    Math.abs(nowSeconds - Number(timestamp)) > TOLERANCE_SECONDS
  )
    return { valid: false, reason: "signature" };

  const mac = createHmac("sha256", secret)
    .update(timestamp + ".")
    .update(body)
    .digest();
  if (!timingSafeEqual(mac, Buffer.from(signature.slice(3), "hex")))
    return { valid: false, reason: "signature" };

  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    return { valid: false, reason: "payload" };
  }
  const parsed = delivery.safeParse(raw);
  if (!parsed.success) return { valid: false, reason: "payload" };
  const { event, data } = parsed.data;
  if (!Object.hasOwn(EVENTS, event)) return { valid: true, orders: [] };
  const state = EVENTS[event as keyof typeof EVENTS];
  const rows = Array.isArray(data) ? data : [data];
  if (!rows.length || rows.length > 20) return { valid: false, reason: "payload" };

  const orders: CaktoOrderNotice[] = [];
  for (const row of rows) {
    const scope = identity.safeParse(row);
    if (!scope.success) return { valid: false, reason: "payload" };
    if (
      scope.data.product.id !== productId ||
      !scope.data.offer ||
      !allowedOfferIds.has(scope.data.offer.id)
    )
      continue;
    const parsedOrder = order.safeParse(row);
    if (!parsedOrder.success || !parsedOrder.data.offer) return { valid: false, reason: "payload" };
    const value = parsedOrder.data;
    const eventAt =
      state === "paid"
        ? value.paidAt
        : state === "refunded"
          ? value.refundedAt
          : (value.chargedbackAt ?? new Date(Number(timestamp) * 1000).toISOString());
    if (
      !eventAt ||
      Date.parse(eventAt) < Date.parse(value.createdAt) ||
      Date.parse(eventAt) > (nowSeconds + TOLERANCE_SECONDS) * 1000 ||
      (state === "paid" && (value.status !== "paid" || !(value.amount && value.amount > 0)))
    )
      return { valid: false, reason: "payload" };
    orders.push({
      productId: value.product.id,
      offerId: value.offer!.id,
      orderId: value.id,
      subscriptionId: value.subscription.id,
      period: value.subscription_period ?? null,
      state,
      callback: value.callback ?? null,
      orderCreatedAt: value.createdAt,
      eventAt,
    });
  }
  return { valid: true, orders };
}

async function readDeliveryBody(request: Request): Promise<Uint8Array | null> {
  const declaredSize = request.headers.get("content-length");
  if (declaredSize && Number(declaredSize) > MAX_DELIVERY_BYTES) return null;
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_DELIVERY_BYTES) {
        void reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export type ApplyCaktoOrder = (notice: CaktoOrderNotice, days: number) => Promise<string>;
const stored = new Set(["applied", "duplicate", "ignored_stale", "pending_binding"]);

export async function handleCaktoWebhook(request: Request, apply: ApplyCaktoOrder) {
  const config = getCaktoWebhookConfig();
  if (!config) return new Response(null, { status: 503 });
  const signature = request.headers.get("X-Cakto-Signature");
  const timestamp = request.headers.get("X-Cakto-Timestamp");
  if (!signature || !timestamp) return new Response(null, { status: 401 });

  let body: Uint8Array | null;
  try {
    body = await readDeliveryBody(request);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body) return new Response(null, { status: 413 });

  const offers = new Map(config.offers.map((offer) => [offer.id, offer.days]));
  const delivery = parseCaktoDelivery({
    body,
    signature,
    timestamp,
    secret: config.secret,
    productId: config.productId,
    allowedOfferIds: new Set(offers.keys()),
  });
  if (!delivery.valid) {
    if (delivery.reason === "payload") console.warn("Cakto webhook: rejected signed payload");
    return new Response(null, { status: delivery.reason === "signature" ? 401 : 422 });
  }
  for (const order of delivery.orders) {
    try {
      const days = offers.get(order.offerId);
      if (!days) throw new Error("Offer unavailable");
      const result = await apply(order, days);
      if (!stored.has(result)) throw new Error("Order was not persisted");
      if (result === "pending_binding")
        console.warn("Cakto webhook: payment recorded without a linked Focli account");
    } catch {
      // Do not log the request, the database response, order IDs, or the secret.
      console.error("Cakto webhook: order persistence failed");
      return new Response(null, { status: 503 });
    }
  }
  return new Response(null, { status: 204 });
}

export function createCaktoCheckoutLink(checkout: string, callback: string) {
  if (!/^[A-Za-z0-9._~-]{1,255}$/.test(callback)) throw new Error("Invalid checkout reference");
  const url = new URL(checkout);
  if (
    url.origin !== "https://pay.cakto.com.br" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !/^\/[A-Za-z0-9_-]{1,64}\/?$/.test(url.pathname)
  )
    throw new Error("Invalid Cakto checkout URL");
  url.searchParams.set("callback", callback);
  return url.toString();
}
