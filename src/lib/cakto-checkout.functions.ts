import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isGaClientId } from "@/lib/ga4-client-id";

const planSchema = z.enum(["premium_monthly", "premium_quarterly", "premium_yearly"]);
type Plan = z.infer<typeof planSchema>;
type CheckoutOffer = { plan: Plan; priceCents: number; days: number };
export type PremiumCheckoutOptions =
  | { provider: "stripe" }
  | { provider: "unavailable" }
  | { provider: "cakto"; offers: CheckoutOffer[] };

const membershipSchema = z.object({
  plan: planSchema,
  paidUntil: z.iso.datetime({ offset: true }),
});
const accountInput = z.object({ userId: z.uuid() });
const cannotVerify = "Não foi possível verificar sua assinatura. Tente novamente.";
const cannotCheckout = "Não foi possível abrir o checkout. Tente novamente em instantes.";

export const getPremiumCheckoutOptions = createServerFn({ method: "GET" }).handler(
  async (): Promise<PremiumCheckoutOptions> => {
    const { getCaktoConfig, isCaktoCheckoutEnabled } = await import("./cakto-config.server");
    if (!isCaktoCheckoutEnabled()) return { provider: "stripe" };
    const config = getCaktoConfig();
    if (!config) return { provider: "unavailable" };
    return {
      provider: "cakto",
      offers: config.offers.map(({ plan, priceCents, days }) => ({ plan, priceCents, days })),
    };
  },
);

export const createCaktoCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const parsed = accountInput
      .extend({ plan: planSchema, gaClientId: z.string().max(64).optional() })
      .strict()
      .parse(input);
    return {
      userId: parsed.userId,
      plan: parsed.plan,
      ...(parsed.gaClientId && isGaClientId(parsed.gaClientId)
        ? { gaClientId: parsed.gaClientId }
        : {}),
    };
  })
  .handler(async ({ data, context }): Promise<{ url: string } | { error: string }> => {
    if (context.userId !== data.userId) return { error: "Sua sessão mudou. Entre novamente." };
    try {
      const { getCaktoConfig, isCaktoCheckoutEnabled } = await import("./cakto-config.server");
      const config = isCaktoCheckoutEnabled() ? getCaktoConfig() : null;
      const offer = config?.offers.find(({ plan }) => plan === data.plan);
      if (!config || !offer) return { error: "Esta oferta está indisponível no momento." };

      const [verified, access, environment] = await Promise.all([
        context.supabase.auth.getUser(),
        context.supabase.rpc("has_premium_access"),
        context.supabase.rpc("premium_environment"),
      ]);
      if (
        verified.error ||
        verified.data.user?.id !== context.userId ||
        verified.data.user.is_anonymous
      )
        return { error: "Não foi possível verificar sua conta." };
      if (access.error || typeof access.data !== "boolean") return { error: cannotVerify };
      if (access.data)
        return { error: "Você já possui uma assinatura Premium. Use Gerenciar assinatura." };
      if (environment.error || environment.data !== "live")
        return {
          error: "O checkout da Cakto está disponível somente no ambiente de pagamentos reais.",
        };

      const [{ supabaseAdmin }, { createCaktoCheckoutLink }] = await Promise.all([
        import("@/integrations/supabase/client.server"),
        import("./cakto-webhook.server"),
      ]);
      const reserved = await supabaseAdmin.rpc("reserve_cakto_checkout", {
        p_user_id: context.userId,
        p_product_id: config.productId,
        p_offer_id: offer.id,
        p_plan: offer.plan,
      });
      if (reserved.error || !reserved.data) return { error: cannotCheckout };
      if (data.gaClientId) {
        try {
          // Not in the generated types until its migration is applied; a missing function only skips analytics.
          await (supabaseAdmin as unknown as SupabaseClient).rpc("attach_ga_client", {
            p_user_id: context.userId,
            p_token: reserved.data,
            p_client_id: data.gaClientId,
          });
        } catch {
          // The checkout link is still returned when analytics storage fails.
        }
      }
      return { url: createCaktoCheckoutLink(offer.checkout, reserved.data) };
    } catch {
      return { error: cannotCheckout };
    }
  });

export const getCaktoMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accountInput.strict().parse(input))
  .handler(async ({ data, context }) => {
    if (context.userId !== data.userId) return { error: "Sua sessão mudou. Entre novamente." };
    try {
      const result = await context.supabase.rpc("cakto_membership_status");
      if (result.error) {
        if (["PGRST202", "42883"].includes(result.error.code)) {
          const { isCaktoCheckoutEnabled } = await import("./cakto-config.server");
          if (!isCaktoCheckoutEnabled()) return { membership: null };
        }
        return { error: cannotVerify };
      }
      if (result.data === null) return { membership: null };
      const parsed = membershipSchema.safeParse(result.data);
      return parsed.success ? { membership: parsed.data } : { error: cannotVerify };
    } catch {
      return { error: cannotVerify };
    }
  });
