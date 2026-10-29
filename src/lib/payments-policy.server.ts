import { SITE_ORIGIN } from "./seo";
import type { StripeEnv } from "./stripe.server";

export function paymentEnvironment(value: unknown): StripeEnv {
  if (value !== "sandbox" && value !== "live")
    throw new Error("Ambiente de pagamento indisponível.");
  if (process.env["FOCLI_HOMOLOGATION"] === "true" && value !== "sandbox")
    throw new Error("Homologação aceita somente pagamentos sandbox.");
  return value;
}

// This value is server configuration, never a request header or browser input.
export function paymentReturnUrl(kind: "checkout" | "portal", environment: StripeEnv) {
  const url = new URL(process.env["PAYMENTS_RETURN_ORIGIN"] ?? SITE_ORIGIN);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (url.protocol !== "https:" && !(environment === "sandbox" && local && url.protocol === "http:"))
  ) {
    throw new Error("Origem de retorno de pagamento inválida.");
  }
  return new URL(kind === "checkout" ? "/premium?checkout=ok" : "/premium", url.origin).href;
}
