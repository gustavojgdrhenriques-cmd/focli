import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckoutModal, PaymentTestModeBanner } from "@/components/volta/Checkout";
import { Faq, PricingCards } from "@/components/volta/Pricing";
import {
  createCaktoCheckout,
  getCaktoMembership,
  getPremiumCheckoutOptions,
  type PremiumCheckoutOptions,
} from "@/lib/cakto-checkout.functions";
import { createPortalSession } from "@/lib/payments.functions";
import { trackEvent } from "@/lib/analytics";
import { readGaClientId } from "@/lib/ga4-client-id";
import { pageSeo } from "@/lib/seo";
import { SocialButtons } from "@/components/volta/AuthLayout";
import { useVolta } from "@/lib/volta-store";

const premiumOrigins = ["daily_limit", "explicacao", "caderno_erros", "plano_estudos"] as const;
type PremiumOrigin = (typeof premiumOrigins)[number];

function premiumReturn(origem: PremiumOrigin | undefined) {
  return origem ? `/premium?origem=${origem}` : "/premium";
}

const enemBenefits = [
  "Questões ilimitadas do ENEM todos os dias (sem limite de 5/dia)",
  "Explicações passo a passo das questões",
  "Caderno de Erros completo com refazer questões",
  "Histórico contínuo de evolução",
];

type CaktoOffer = Extract<PremiumCheckoutOptions, { provider: "cakto" }>["offers"][number];
const planLabels: Record<CaktoOffer["plan"], string> = {
  premium_monthly: "Mensal",
  premium_quarterly: "Trimestral",
  premium_yearly: "Anual",
};
const formatBrl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeZone: "America/Fortaleza",
});
const caktoSubscriptions = "https://assinatura.cakto.com.br";
const managementUnavailable =
  "Não foi possível abrir o gerenciamento da assinatura. Tente novamente.";

export const Route = createFileRoute("/_volta/premium")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { origem?: PremiumOrigin } => {
    const origem = premiumOrigins.find((item) => item === search["origem"]);
    return origem ? { origem } : {};
  },
  loader: () => getPremiumCheckoutOptions(),
  head: ({ loaderData }) => {
    const title =
      loaderData?.provider === "stripe"
        ? "Focli Premium — Planos mensal e anual"
        : "Focli Premium — Planos e assinatura";
    const description =
      "Compare os planos do Focli e confira os benefícios, preços e condições da assinatura.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        ...pageSeo("/premium").meta,
      ],
      links: pageSeo("/premium").links,
    };
  },
  component: Premium,
});

function Premium() {
  const { origem } = Route.useSearch();
  const checkoutOptions = Route.useLoaderData();
  const { mode, session, isPremium, refreshPremium, enemPractice } = useVolta();
  const userId = mode === "user" ? session?.user.id : undefined;
  const reloadPractice = enemPractice.reload;

  useEffect(() => {
    // checkout=ok only refreshes entitlement. The webhook is what confirms payment.
    if (!userId || new URLSearchParams(window.location.search).get("checkout") !== "ok") return;
    toast("Verificando sua assinatura", {
      description: "O acesso depende da confirmação do pagamento.",
    });
    const timer = window.setTimeout(() => {
      void refreshPremium();
      void reloadPractice();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [userId, refreshPremium, reloadPractice]);

  return (
    <PremiumPlans
      key={userId ?? mode}
      options={checkoutOptions}
      userId={userId}
      isPremium={isPremium}
      origem={origem}
    />
  );
}

function PremiumPlans({
  options,
  userId,
  isPremium,
  origem,
}: {
  options: PremiumCheckoutOptions;
  userId: string | undefined;
  isPremium: boolean;
  origem: PremiumOrigin | undefined;
}) {
  const { mode, refreshPremium, enemPractice } = useVolta();
  const returnTo = premiumReturn(origem);
  const [annual, setAnnual] = useState(true);
  const [stripeCheckout, setStripeCheckout] = useState<"premium_monthly" | "premium_yearly" | null>(
    null,
  );
  const [pendingOffer, setPendingOffer] = useState<CaktoOffer["plan"] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [managing, setManaging] = useState(false);
  const requestInFlight = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const navigate = useNavigate();
  const startCaktoCheckout = useServerFn(createCaktoCheckout);
  const readMembership = useServerFn(getCaktoMembership);
  const portal = useServerFn(createPortalSession);
  const membership = useQuery({
    queryKey: ["cakto-membership", userId],
    enabled: Boolean(userId && isPremium),
    queryFn: async () => {
      if (!userId) throw new Error(managementUnavailable);
      const result = await readMembership({ data: { userId } });
      if (result.error || !("membership" in result)) throw new Error(managementUnavailable);
      return result.membership;
    },
    retry: false,
    gcTime: 0,
  });

  const subscribe = async (offer?: CaktoOffer) => {
    if (isPremium || mode === "loading" || requestInFlight.current) return;
    if (!userId) {
      toast("Entre para assinar", { description: "O Premium fica ligado à sua conta." });
      await navigate({ to: "/entrar", search: { next: returnTo } });
      return;
    }
    if (!offer) {
      if (options.provider === "stripe") {
        const plan = annual ? "premium_yearly" : "premium_monthly";
        trackEvent("checkout_started", { provider: "stripe", plan });
        setStripeCheckout(plan);
      }
      return;
    }
    const gaClientId = readGaClientId(document.cookie);
    trackEvent("checkout_started", { provider: "cakto", plan: offer.plan });
    requestInFlight.current = true;
    setPendingOffer(offer.plan);
    try {
      const result = await startCaktoCheckout({
        data: {
          userId,
          plan: offer.plan,
          ...(gaClientId ? { gaClientId } : {}),
        },
      });
      if (!mounted.current) return;
      if ("error" in result) toast.error(result.error);
      else window.location.assign(result.url);
    } catch {
      if (mounted.current) toast.error("Não foi possível abrir o checkout. Tente novamente.");
    } finally {
      requestInFlight.current = false;
      if (mounted.current) setPendingOffer(null);
    }
  };

  const manageStripe = async () => {
    if (managing || !userId) return;
    setManaging(true);
    try {
      const result = await portal({ data: {} });
      if (!mounted.current) return;
      if ("error" in result) toast.error(result.error);
      else window.location.assign(result.url);
    } catch {
      if (mounted.current) toast.error(managementUnavailable);
    } finally {
      if (mounted.current) setManaging(false);
    }
  };

  const refreshAccess = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshPremium();
      await enemPractice.reload();
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  };

  return (
    <div className="text-center">
      {options.provider === "stripe" && (
        <div className="-mt-4 mb-6">
          <PaymentTestModeBanner />
        </div>
      )}
      {stripeCheckout && (
        <CheckoutModal priceId={stripeCheckout} onClose={() => setStripeCheckout(null)} />
      )}
      <p className="eyebrow">Focli Premium</p>
      <h1 className="mt-4 text-3xl font-bold leading-tight md:text-[2.3rem]">
        Mais prática para o ENEM
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Pratique sem limite e organize sua revisão no Caderno de Erros.
      </p>
      <ul className="mx-auto mt-6 grid max-w-3xl list-disc gap-2 pl-5 text-left text-sm text-muted-foreground sm:grid-cols-2">
        {enemBenefits.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {!userId && mode !== "loading" && (
        <section
          aria-label="Entrar para assinar"
          className="card-soft mx-auto mt-6 max-w-xl p-5 text-left"
        >
          <h2 className="font-display text-lg font-semibold">
            Entre para vincular o Plus à sua conta
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            O pagamento precisa de uma conta. Depois do login você volta para esta página.
          </p>
          <div className="mt-4">
            <SocialButtons next={returnTo} />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/entrar"
              search={{ next: returnTo }}
              className="btn-primary inline-flex min-h-11 items-center px-4 text-sm"
            >
              Entrar com e-mail
            </Link>
            <Link
              to="/cadastro"
              search={{ next: returnTo }}
              className="btn-outline inline-flex min-h-11 items-center px-4 text-sm"
            >
              Criar conta
            </Link>
          </div>
        </section>
      )}

      {options.provider === "cakto" && (
        <>
          <div
            aria-label="Planos Premium"
            className="mx-auto grid max-w-3xl gap-4 text-left sm:grid-cols-3"
          >
            {options.offers.map((offer) => (
              <section
                key={offer.plan}
                className={
                  "card-soft relative flex flex-col gap-3 p-5 " +
                  (offer.plan === "premium_quarterly" ? "ring-2 ring-primary" : "")
                }
              >
                {offer.plan === "premium_quarterly" && (
                  <p className="w-fit rounded-full bg-primary px-2.5 py-1 text-[0.7rem] font-bold text-primary-foreground">
                    Mais escolhido • Pix na hora
                  </p>
                )}
                <h2 className="font-display text-xl font-bold">{planLabels[offer.plan]}</h2>
                <p className="text-2xl font-bold">{formatBrl.format(offer.priceCents / 100)}</p>
                <p className="text-sm text-muted-foreground">Renovação a cada {offer.days} dias</p>
                <p className="text-sm font-semibold">Pix na hora ou Cartão</p>
                <button
                  type="button"
                  disabled={isPremium || mode === "loading" || pendingOffer !== null}
                  onClick={() => void subscribe(offer)}
                  className="btn-primary mt-2 min-h-11 w-full px-3 py-2 text-sm disabled:opacity-60"
                >
                  {isPremium
                    ? "Você já é Premium"
                    : pendingOffer === offer.plan
                      ? "Abrindo checkout…"
                      : `Assinar ${planLabels[offer.plan].toLowerCase()} · Pix ou cartão`}
                </button>
                <p className="text-xs text-muted-foreground">
                  Liberação imediata no Pix • Sem surpresas
                </p>
              </section>
            ))}
          </div>
        </>
      )}

      {options.provider === "stripe" && (
        <>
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
            <PricingCards
              annual={annual}
              inApp
              onSubscribe={() => void subscribe()}
              isPremium={isPremium}
            />
          </div>
        </>
      )}

      {options.provider === "unavailable" && !isPremium && (
        <p className="mt-6 text-sm" role="status">
          O checkout está temporariamente indisponível.
        </p>
      )}

      {isPremium && userId && (
        <section className="mt-6">
          {membership.isPending ? (
            <p role="status" className="text-sm">
              Verificando sua assinatura…
            </p>
          ) : membership.isError ? (
            <>
              <p role="alert" className="text-sm">
                {managementUnavailable}
              </p>
              <button
                type="button"
                onClick={() => void membership.refetch()}
                className="min-h-11 text-sm text-primary underline"
              >
                Tentar novamente
              </button>
            </>
          ) : membership.data ? (
            <>
              <p className="text-sm text-muted-foreground">
                Plano {planLabels[membership.data.plan].toLowerCase()} · Acesso pago até{" "}
                {formatDate.format(new Date(membership.data.paidUntil))}
              </p>
              <a
                href={caktoSubscriptions}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center text-sm text-primary underline"
              >
                Gerenciar assinatura na Cakto
              </a>
            </>
          ) : (
            <button
              type="button"
              disabled={managing}
              onClick={() => void manageStripe()}
              className="min-h-11 text-sm text-primary underline disabled:opacity-60"
            >
              {managing ? "Abrindo gerenciamento…" : "Gerenciar assinatura"}
            </button>
          )}
        </section>
      )}

      {!isPremium && userId && options.provider === "cakto" && (
        <div className="mt-6">
          <p className="text-sm text-muted-foreground">
            O Premium é liberado após a confirmação do pagamento.
          </p>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void refreshAccess()}
            className="min-h-11 text-sm text-primary underline disabled:opacity-60"
          >
            {refreshing ? "Verificando acesso…" : "Já paguei. Atualizar acesso"}
          </button>
        </div>
      )}
      {options.provider === "cakto" && !isPremium && (
        <Link
          to="/hoje"
          className="mt-4 inline-flex min-h-11 items-center text-sm text-primary underline"
        >
          Continuar no gratuito
        </Link>
      )}
      {userId && !membership.data && (
        <div className="mt-3">
          <a
            href={caktoSubscriptions}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center text-sm text-primary underline"
          >
            Consultar pagamentos na Cakto
          </a>
        </div>
      )}

      <h2 className="mb-8 mt-12 text-2xl font-bold">Dúvidas sobre a assinatura</h2>
      <div className="text-left">
        <Faq
          items={[
            [
              "Como funciona a assinatura?",
              "A cobrança é recorrente no período selecionado. Ao cancelar futuras renovações, seu acesso continua até o fim do período já pago.",
            ],
            [
              "Posso continuar gratuitamente?",
              "Sim. Missões, timer de foco, XP e seu companheiro continuam gratuitos.",
            ],
          ]}
        />
      </div>
    </div>
  );
}
