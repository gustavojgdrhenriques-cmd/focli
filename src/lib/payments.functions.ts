import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createStripeClient } from "./stripe.server";
import { paymentEnvironment, paymentReturnUrl } from "./payments-policy.server";
import { CheckoutUnavailable, prepareCheckout } from "./checkout.server";

export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ priceId: z.enum(["premium_monthly", "premium_yearly"]) })
      .strict()
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<{ clientSecret: string } | { error: string }> => {
    try {
      const userResult = await context.supabase.auth.getUser();
      const user = userResult.data.user;
      if (userResult.error || !user || user.id !== context.userId)
        return { error: "Não foi possível verificar sua conta." };
      const access = await context.supabase.rpc("has_premium_access");
      if (access.error || typeof access.data !== "boolean")
        return { error: "Não foi possível verificar sua assinatura." };
      if (access.data)
        return { error: "Você já possui uma assinatura Premium. Use Gerenciar assinatura." };
      const config = await context.supabase.rpc("premium_environment");
      if (config.error) return { error: "Não foi possível verificar o ambiente de pagamento." };
      const environment = paymentEnvironment(config.data);
      if (environment === "live") {
        const { isCaktoCheckoutEnabled } = await import("./cakto-config.server");
        if (isCaktoCheckoutEnabled())
          return { error: "Escolha um dos planos disponíveis na página Premium para assinar." };
      }
      const returnUrl = paymentReturnUrl("checkout", environment);
      const { checkoutReservations } = await import("./checkout-reservation.server");
      return await prepareCheckout(
        { userId: context.userId, priceId: data.priceId, returnUrl, email: user.email ?? null },
        environment,
        checkoutReservations,
        createStripeClient(environment),
      );
    } catch (error) {
      return {
        error:
          error instanceof CheckoutUnavailable
            ? error.message
            : "Não foi possível preparar o checkout com segurança. Tente novamente em instantes.",
      };
    }
  });

export const createPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({})
      .strict()
      .parse(input ?? {}),
  )
  .handler(async ({ context }): Promise<{ url: string } | { error: string }> => {
    try {
      const config = await context.supabase.rpc("premium_environment");
      if (config.error) return { error: "Não foi possível verificar o ambiente de pagamento." };
      const environment = paymentEnvironment(config.data);
      const returnUrl = paymentReturnUrl("portal", environment);
      const { data: sub, error } = await context.supabase
        .from("subscriptions")
        .select("stripe_customer_id")
        .eq("user_id", context.userId)
        .eq("environment", environment)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) return { error: "Não foi possível recuperar sua assinatura. Tente novamente." };
      if (!sub?.stripe_customer_id) return { error: "Nenhuma assinatura encontrada." };
      const portal = await createStripeClient(environment).billingPortal.sessions.create({
        customer: sub.stripe_customer_id,
        return_url: returnUrl,
      });
      return { url: portal.url };
    } catch {
      return { error: "Não foi possível abrir o gerenciamento da assinatura. Tente novamente." };
    }
  });
