import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckoutModal, PaymentTestModeBanner } from "@/components/volta/Checkout";
import { Faq } from "@/components/volta/Pricing";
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

const plusPlanFeatures = [
  "Caderno de Erros exclusivo",
  "Comentários disponíveis nas questões",
  "Progresso e histórico por área",
  "Pix ou cartão",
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
        ? "Focli Plus — Planos mensal e anual"
        : "Focli Plus — Planos e assinatura";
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
      toast("Entre para assinar", { description: "O Plus fica ligado à sua conta." });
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

  const monthlyEquivalent = (priceCents: number, months: number) =>
    formatBrl.format(priceCents / 100 / months);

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
      <p className="enem-kicker-plus">Focli Plus · Planos de estudo</p>
      <h1 className="mx-auto mt-4 max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight md:text-[2.6rem]">
        Focli Plus para revisar seus erros no ENEM
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[var(--enem-muted)] sm:text-base">
        Mantenha 5 questões grátis e o progresso por área, ou desbloqueie o Caderno de Erros e
        comentários disponíveis nas questões, com Pix ou cartão.
      </p>

      <div className="mx-auto mt-8 grid max-w-4xl gap-3 text-left sm:grid-cols-2">
        <section className="enem-card p-4 sm:p-5">
          <p className="w-fit rounded-full border border-[var(--enem-line)] px-2.5 py-1 text-[0.7rem] font-bold">
            Gratuito
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--enem-muted)]">
            5 questões por dia • Progresso por área • Gabarito com conta gratuita
          </p>
        </section>
        <section className="enem-card-highlight p-4 sm:p-5">
          <p className="w-fit rounded-full border border-[var(--enem-highlight-border)] px-2.5 py-1 text-[0.7rem] font-bold text-[var(--enem-highlight-border)]">
            Focli Plus
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--enem-muted)]">
            Caderno de Erros exclusivo • Comentários disponíveis nas questões • Progresso e
            histórico por área
          </p>
        </section>
      </div>

      {!userId && mode !== "loading" && (
        <section
          aria-label="Entrar para assinar"
          className="enem-card mx-auto mt-6 max-w-xl p-5 text-left"
        >
          <h2 className="font-display text-lg font-semibold">
            Entre para vincular o Plus à sua conta
          </h2>
          <p className="mt-2 text-sm text-[var(--enem-muted)]">
            O pagamento precisa de uma conta. Depois do login você volta para esta página.
          </p>
          <div className="mt-4">
            <SocialButtons next={returnTo} />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/entrar"
              search={{ next: returnTo }}
              className="enem-button inline-flex min-h-11 items-center px-4 text-sm"
            >
              Entrar com e-mail
            </Link>
            <Link
              to="/cadastro"
              search={{ next: returnTo }}
              className="enem-button enem-button-secondary inline-flex min-h-11 items-center px-4 text-sm"
            >
              Criar conta
            </Link>
          </div>
        </section>
      )}

      {options.provider === "cakto" && (
        <div
          aria-label="Planos Plus"
          className="mx-auto mt-8 grid max-w-5xl gap-4 text-left md:grid-cols-3"
        >
          {options.offers.map((offer) => {
            const featured = offer.plan === "premium_quarterly";
            const months =
              offer.plan === "premium_yearly" ? 12 : offer.plan === "premium_quarterly" ? 3 : 1;
            return (
              <section
                key={offer.plan}
                className={
                  "enem-plan-card relative flex flex-col gap-3 p-5 sm:p-6 " +
                  (featured ? "enem-plan-featured" : "")
                }
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="enem-kicker">{planLabels[offer.plan]}</h2>
                  {featured && (
                    <p className="rounded-full bg-[var(--enem-highlight)] px-2.5 py-1 text-[0.7rem] font-bold text-[var(--enem-highlight-border)]">
                      Mais escolhido
                    </p>
                  )}
                  {offer.plan === "premium_yearly" && (
                    <p className="rounded-full border border-[var(--enem-line)] px-2.5 py-1 text-[0.7rem] font-bold">
                      Melhor custo-benefício
                    </p>
                  )}
                </div>
                <p className="font-display text-3xl font-semibold tracking-tight">
                  {formatBrl.format(offer.priceCents / 100)}
                  <span className="ml-1 text-base font-medium text-[var(--enem-muted)]">
                    {offer.plan === "premium_monthly"
                      ? "/mês"
                      : offer.plan === "premium_quarterly"
                        ? " trimestral"
                        : " anual"}
                  </span>
                </p>
                {months > 1 && (
                  <p className="text-sm text-[var(--enem-muted)]">
                    Equivale a {monthlyEquivalent(offer.priceCents, months)}/mês
                  </p>
                )}
                <p className="text-sm text-[var(--enem-muted)]">
                  Renovação a cada {offer.days} dias
                </p>
                <p className="text-sm font-semibold">Pix ou cartão</p>
                <ul className="space-y-2 text-sm">
                  {plusPlanFeatures.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span aria-hidden>•</span>
                      {item}
                    </li>
                  ))}
                  {featured && <li>Economia de 16% em relação ao mensal</li>}
                  {offer.plan === "premium_yearly" && <li>Economia de 37% em relação ao mensal</li>}
                </ul>
                <button
                  type="button"
                  disabled={isPremium || mode === "loading" || pendingOffer !== null}
                  onClick={() => void subscribe(offer)}
                  className={
                    "mt-2 min-h-11 w-full px-3 py-2 text-sm disabled:opacity-60 " +
                    (featured ? "enem-button" : "enem-button enem-button-secondary")
                  }
                >
                  {isPremium
                    ? "Você já é Plus"
                    : pendingOffer === offer.plan
                      ? "Abrindo checkout…"
                      : `Assinar ${planLabels[offer.plan].toLowerCase()} · Pix ou cartão`}
                </button>
                <p className="text-xs text-[var(--enem-muted)]">Liberação imediata no Pix</p>
              </section>
            );
          })}
        </div>
      )}

      {options.provider === "stripe" && (
        <>
          <div className="mx-auto mb-8 mt-8 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-xl border border-[var(--enem-line)] bg-[var(--enem-soft)] p-1">
            <button
              type="button"
              aria-pressed={!annual}
              onClick={() => setAnnual(false)}
              className={`min-h-11 rounded-lg px-3 py-2 text-sm sm:px-5 ${!annual ? "bg-[var(--enem-surface)] font-semibold text-[var(--enem-blue)]" : "text-[var(--enem-muted)]"}`}
            >
              Mensal
            </button>
            <button
              type="button"
              aria-pressed={annual}
              onClick={() => setAnnual(true)}
              className={`min-h-11 rounded-lg px-3 py-2 text-sm sm:px-5 ${annual ? "bg-[var(--enem-surface)] font-semibold text-[var(--enem-blue)]" : "text-[var(--enem-muted)]"}`}
            >
              Anual{" "}
              <span className="ml-1 rounded bg-[var(--enem-soft)] px-1.5 py-0.5 text-[0.6rem]">
                Economize 37%
              </span>
            </button>
          </div>
          <h2 className="sr-only">Planos</h2>
          <div className="mx-auto grid max-w-3xl gap-4 text-left md:grid-cols-2">
            <section className="enem-plan-card flex flex-col p-6">
              <p className="enem-kicker">Gratuito</p>
              <h3 className="mt-3 font-display text-2xl font-semibold">Seu primeiro passo</h3>
              <p className="mt-2 text-sm text-[var(--enem-muted)]">
                O essencial para começar. E continuar.
              </p>
              <p className="mt-6 font-display text-3xl font-semibold">Grátis</p>
              <Link to="/hoje" className="enem-button enem-button-secondary mt-8 w-full">
                Continuar no gratuito
              </Link>
            </section>
            <section className="enem-plan-card enem-plan-featured flex flex-col p-6">
              <p className="enem-kicker-plus">Plus</p>
              <h3 className="mt-3 font-display text-2xl font-semibold">Focli Plus</h3>
              <p className="mt-2 text-sm text-[var(--enem-muted)]">
                Caderno de Erros exclusivo e comentários disponíveis nas questões.
              </p>
              <p className="mt-6 font-display text-3xl font-semibold">
                {annual ? "R$ 149,90" : "R$ 19,90"}
                <span className="ml-1 text-base font-medium text-[var(--enem-muted)]">
                  {annual ? "/ ano" : "/ mês"}
                </span>
              </p>
              <button
                type="button"
                onClick={() => void subscribe()}
                disabled={isPremium}
                className="enem-button mt-8 w-full disabled:opacity-60"
              >
                {isPremium ? "Você já é Plus" : "Assinar o Plus"}
              </button>
            </section>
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
                className="enem-link min-h-11 text-sm"
              >
                Tentar novamente
              </button>
            </>
          ) : membership.data ? (
            <>
              <p className="text-sm text-[var(--enem-muted)]">
                Plano {planLabels[membership.data.plan].toLowerCase()} · Acesso pago até{" "}
                {formatDate.format(new Date(membership.data.paidUntil))}
              </p>
              <a
                href={caktoSubscriptions}
                target="_blank"
                rel="noreferrer"
                className="enem-link inline-flex min-h-11 items-center text-sm"
              >
                Gerenciar assinatura na Cakto
              </a>
            </>
          ) : (
            <button
              type="button"
              disabled={managing}
              onClick={() => void manageStripe()}
              className="enem-link min-h-11 text-sm disabled:opacity-60"
            >
              {managing ? "Abrindo gerenciamento…" : "Gerenciar assinatura"}
            </button>
          )}
        </section>
      )}

      {!isPremium && userId && options.provider === "cakto" && (
        <div className="mt-6">
          <p className="text-sm text-[var(--enem-muted)]">
            O Plus é liberado após a confirmação do pagamento.
          </p>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void refreshAccess()}
            className="enem-link min-h-11 text-sm disabled:opacity-60"
          >
            {refreshing ? "Verificando acesso…" : "Já paguei. Atualizar acesso"}
          </button>
        </div>
      )}
      {options.provider === "cakto" && !isPremium && (
        <Link to="/hoje" className="enem-link mt-4 inline-flex min-h-11 items-center text-sm">
          Continuar no gratuito
        </Link>
      )}
      {userId && !membership.data && (
        <div className="mt-3">
          <a
            href={caktoSubscriptions}
            target="_blank"
            rel="noreferrer"
            className="enem-link inline-flex min-h-11 items-center text-sm"
          >
            Consultar pagamentos na Cakto
          </a>
        </div>
      )}

      <p className="mx-auto mt-10 max-w-3xl text-xs leading-relaxed text-[var(--enem-muted)]">
        Liberação imediata via Pix • Pix ou cartão • Cancelamento das próximas cobranças • Dúvidas?{" "}
        <a className="enem-link" href="mailto:suporte@focli.com.br">
          suporte@focli.com.br
        </a>
      </p>

      <h2 className="mb-8 mt-12 font-display text-2xl font-semibold">Dúvidas sobre a assinatura</h2>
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
