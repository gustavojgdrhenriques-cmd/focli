import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { useServerFn } from "@tanstack/react-start";
import { X } from "lucide-react";
import { useCallback } from "react";
import { getStripe } from "@/lib/stripe";
import { createCheckoutSession } from "@/lib/payments.functions";

export function PaymentTestModeBanner() {
  const token = import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"] as string | undefined;
  if (!token)
    return (
      <div className="w-full bg-destructive/10 px-4 py-2 text-center text-xs text-destructive">
        Os pagamentos reais ainda não foram ativados.
      </div>
    );
  if (token.startsWith("pk_test_"))
    return (
      <div className="w-full bg-gold/20 px-4 py-2 text-center text-xs text-foreground">
        Pagamentos no preview estão em modo de teste. Use o cartão 4242 4242 4242 4242.
      </div>
    );
  return null;
}

export function CheckoutModal({
  priceId,
  onClose,
}: {
  priceId: "premium_monthly" | "premium_yearly";
  onClose: () => void;
}) {
  const create = useServerFn(createCheckoutSession);
  const fetchClientSecret = useCallback(async () => {
    const r = await create({ data: { priceId } });
    if ("error" in r) throw new Error(r.error);
    return r.clientSecret;
  }, [create, priceId]);
  return (
    <div className="fixed inset-0 z-50 grid items-start justify-items-center overflow-y-auto bg-foreground/40 p-2 sm:items-center sm:p-4">
      <div className="relative min-w-0 w-full max-w-[560px] rounded-3xl bg-card p-2 pt-14 sm:p-4 sm:pt-14">
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-2 top-2 grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted sm:right-3"
        >
          <X className="h-5 w-5" />
        </button>
        <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      </div>
    </div>
  );
}
