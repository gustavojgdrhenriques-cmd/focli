import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckoutModal, PaymentTestModeBanner } from "@/components/volta/Checkout";
import { createPortalSession } from "@/lib/payments.functions";
import { useVolta } from "@/lib/volta-store";
import { Faq, PricingCards } from "@/components/volta/Pricing";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/_volta/premium")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Focli Premium — Planos mensal e anual" },
      {
        name: "description",
        content:
          "Compare o plano gratuito e o Focli Premium: R$ 19,90/mês ou R$ 149,90/ano. Confira as condições de pagamento e cancelamento da assinatura.",
      },
      { property: "og:title", content: "Focli Premium — Planos mensal e anual" },
      {
        property: "og:description",
        content:
          "Conheça os planos do Focli, os preços da assinatura e as condições de pagamento e cancelamento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/premium").meta,
    ],
    links: pageSeo("/premium").links,
  }),
  component: Premium,
});

function Premium() {
  const [annual, setAnnual] = useState(true);
  const [checkout, setCheckout] = useState<"premium_monthly" | "premium_yearly" | null>(null);
  const { mode, isPremium, refreshPremium } = useVolta();
  const navigate = useNavigate();
  const portal = useServerFn(createPortalSession);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("checkout") === "ok") {
      toast("Verificando sua assinatura", {
        description: "O acesso depende da confirmação do pagamento.",
      });
      const t = setTimeout(() => void refreshPremium(), 2500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [refreshPremium]);
  const subscribe = () => {
    if (mode !== "user") {
      toast("Crie uma conta para assinar", { description: "O Premium fica ligado à sua conta." });
      navigate({ to: "/cadastro" });
      return;
    }
    setCheckout(annual ? "premium_yearly" : "premium_monthly");
  };
  const manage = async () => {
    const r = await portal({ data: {} });
    if ("error" in r) return void toast(r.error);
    window.open(r.url, "_blank");
  };
  return (
    <div className="text-center">
      <div className="-mt-4 mb-6">
        <PaymentTestModeBanner />
      </div>
      {checkout && <CheckoutModal priceId={checkout} onClose={() => setCheckout(null)} />}
      <p className="eyebrow">Focli Premium</p>
      <h1 className="mt-4 text-3xl font-bold leading-tight md:text-[2.3rem]">
        Mais possibilidades.
        <br /> O mesmo ritmo: o seu.
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Um espaço extra para o seu foco florescer. Sem cobrança para ser perfeito.
      </p>
      <div className="mx-auto mb-10 mt-8 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-xl border border-border bg-muted p-1 sm:mb-12">
        <button
          type="button"
          aria-pressed={!annual}
          onClick={() => setAnnual(false)}
          className={`min-h-11 rounded-lg px-3 py-2 text-sm sm:px-5 ${!annual ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}
        >
          Mensal
        </button>
        <button
          type="button"
          aria-pressed={annual}
          onClick={() => setAnnual(true)}
          className={`min-h-11 rounded-lg px-3 py-2 text-sm sm:px-5 ${annual ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}
        >
          Anual{" "}
          <span className="ml-1 rounded bg-mint px-1.5 py-0.5 text-[0.6rem] text-mint-foreground">
            Economize 37%
          </span>
        </button>
      </div>
      <h2 className="sr-only">Planos</h2>
      <div className="text-left">
        <PricingCards annual={annual} inApp onSubscribe={subscribe} isPremium={isPremium} />
      </div>
      {isPremium ? (
        <button onClick={manage} className="mt-6 min-h-11 text-sm text-primary underline">
          Gerenciar assinatura
        </button>
      ) : (
        <p className="mt-6 text-[0.7rem] text-subtle">Cancele quando quiser. Pagamento seguro.</p>
      )}
      <h2 className="mb-8 mt-16 text-2xl font-bold">Um pouco mais de clareza</h2>
      <div className="text-left">
        <Faq
          items={[
            [
              "Como funciona a assinatura?",
              "Você paga mensal ou anualmente e pode cancelar quando quiser em Gerenciar assinatura. O acesso continua até o fim do período já pago.",
            ],
            [
              "O que muda ao experimentar o Premium?",
              "Os recursos adicionais estão em validação antes de serem incluídos nesta oferta. Confira as condições atuais antes de assinar.",
            ],
            [
              "Posso continuar gratuitamente?",
              "Sempre. Missões, timer de foco, XP e seu companheiro continuam gratuitos.",
            ],
          ]}
        />
      </div>
    </div>
  );
}
