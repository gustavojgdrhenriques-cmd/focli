export type CaktoPlan = "premium_monthly" | "premium_quarterly" | "premium_yearly";

type CaktoOffer = {
  id: string;
  plan: CaktoPlan;
  checkout: string;
  priceCents: number;
  days: number;
};

const catalog = {
  productId: "167fe10c-853d-45c9-8542-72b83e357e9c",
  offers: [
    {
      id: "abo6oay",
      plan: "premium_monthly",
      checkout: "https://pay.cakto.com.br/abo6oay",
      priceCents: 1990,
      days: 30,
    },
    {
      id: "di9bggj",
      plan: "premium_quarterly",
      checkout: "https://pay.cakto.com.br/di9bggj",
      priceCents: 4990,
      days: 90,
    },
    {
      id: "6teukap",
      plan: "premium_yearly",
      checkout: "https://pay.cakto.com.br/6teukap",
      priceCents: 14990,
      days: 365,
    },
  ] satisfies CaktoOffer[],
};

export function isCaktoCheckoutEnabled() {
  return process.env["CAKTO_CHECKOUT_ENABLED"] === "true";
}

export function getCaktoWebhookConfig() {
  // Webhooks continue to process payments even if new Cakto checkouts are paused.
  const secret = process.env["CAKTO_WEBHOOK_SECRET"];
  if (!secret || !/^[\x21-\x7e]{24,256}$/.test(secret)) return null;
  return { ...catalog, secret };
}

export function getCaktoConfig() {
  return isCaktoCheckoutEnabled() && getCaktoWebhookConfig() ? catalog : null;
}
