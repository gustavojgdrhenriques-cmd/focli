import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  HeadContent,
  RouterContextProvider,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { RewardsPanel } from "@/components/arena/RewardsPanel";
import { AdvancedStatistics } from "@/components/volta/AdvancedStatistics";
import { CustomJourneys } from "@/components/volta/CustomJourneys";
import { PricingCards } from "@/components/volta/Pricing";
import { WeeklyPlanning } from "@/components/volta/WeeklyPlanning";
import { HOME_FAQ } from "@/lib/faq";
import { routeTree } from "@/routeTree.gen";
import { Route as PremiumRoute } from "@/routes/_volta.premium";
import { Route as MascotRoute } from "@/routes/_volta.mascote";
import { Route as JornadasRoute } from "@/routes/_volta.jornadas";

const harness = vi.hoisted(() => ({
  mode: "none" as "none" | "loading" | "guest" | "user",
  isPremium: false,
}));

vi.mock("@/lib/volta-store", () => ({
  VoltaProvider: ({ children }: { children: ReactNode }) => children,
  useVolta: () => ({
    mode: harness.mode,
    isPremium: harness.isPremium,
    premiumError: null,
    dataError: null,
    startGuest: vi.fn(),
    signOut: vi.fn(),
    refreshData: vi.fn(),
    refreshPremium: vi.fn(),
    refreshDocuments: vi.fn(),
    updateProfile: vi.fn(),
    advanceJourney: vi.fn(),
    saveJourney: vi.fn(),
    deleteJourney: vi.fn(),
    savePlan: vi.fn(),
    getStatistics: vi.fn(),
    customJourneys: [],
    weeklyPlans: [],
    xp: 0,
    session:
      harness.mode === "user" ? { user: { id: "11111111-1111-4111-8111-111111111111" } } : null,
    state: {
      profile: { display_name: "Ana", mascot_name: "Volti", mascot_color: "lavanda" },
      sessions: [],
      missions: [],
      journeys: {},
    },
    enemPractice: { reload: vi.fn() },
  }),
}));

const caktoOffers = {
  provider: "cakto" as const,
  offers: [
    { plan: "premium_monthly" as const, priceCents: 1990, days: 30 },
    { plan: "premium_quarterly" as const, priceCents: 4990, days: 90 },
    { plan: "premium_yearly" as const, priceCents: 14990, days: 365 },
  ],
};

const originalLoader = PremiumRoute.options.loader;
afterAll(() => {
  if (originalLoader) PremiumRoute.options.loader = originalLoader;
});
afterEach(() => {
  cleanup();
  harness.mode = "none";
  harness.isPremium = false;
  vi.restoreAllMocks();
});

function routerAt(path: string) {
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
  });
}

async function show(path: string) {
  const router = routerAt(path);
  await router.load();
  const view = render(<RouterProvider router={router} />);
  return { router, ...view };
}

function expectNoPremium(root: ParentNode = document.body) {
  const labels = [...root.querySelectorAll("[aria-label]")].map(
    (node) => node.getAttribute("aria-label") ?? "",
  );
  expect(`${root.textContent ?? ""}\n${labels.join("\n")}`).not.toMatch(/Premium/);
}

function materialLink(name: string, slug: string) {
  const link = screen.getByRole("link", { name: (accessibleName) => accessibleName === name });
  expect(link).toHaveAttribute("href", `/materiais/${slug}`);
  expect(link).toHaveClass("enem-link", "font-semibold");
  expect(link.getAttribute("href")).not.toMatch(/\/$/);
  return link;
}

type HeadMeta = { title?: string; property?: string; content?: string };
type HeadFn = (ctx: { loaderData?: { provider?: string } }) => { meta?: HeadMeta[] };

function headTitles(provider?: string) {
  const head = PremiumRoute.options.head as HeadFn;
  const meta = head(provider ? { loaderData: { provider } } : {}).meta ?? [];
  return {
    title: meta.find((item) => item.title)?.title,
    og: meta.find((item) => item.property === "og:title")?.content,
  };
}

describe("internal study links and public copy", () => {
  it("links the schedule guide phrases to the canonical material urls", async () => {
    await show("/guia-cronograma-de-estudos-enem");
    const practice = materialLink(
      "Resolver questões que já caíram",
      "como-estudar-por-questoes-enem",
    );
    expect(practice.parentElement).toHaveTextContent(
      "Resolver questões que já caíram mostra como o conteúdo é cobrado e onde estão suas dúvidas. Inclua um pouco de prática em todos os dias de estudo, mesmo que o bloco principal seja de leitura.",
    );
    const past = materialLink("questões de provas anteriores", "questoes-enem-com-gabarito");
    expect(past.parentElement).toHaveTextContent(
      "No Focli, a missão diária reúne questões de provas anteriores das quatro áreas objetivas e leva cerca de 10 minutos.",
    );
    const notebook = materialLink("Caderno de Erros", "caderno-de-erros-enem");
    expect(notebook.parentElement).toHaveTextContent(
      "No Focli Plus, o Caderno de Erros reúne as questões que você errou, e a tela de progresso mostra seus acertos por área.",
    );
  });

  it("links the timer example and says the basic records do not require Plus", async () => {
    await show("/guia-timer-de-estudo");
    const link = materialLink("tentar uma questão", "como-estudar-por-questoes-enem");
    expect(link.parentElement).toHaveTextContent(
      "Defina algo que você possa conferir depois: ler duas páginas e anotar uma dúvida, tentar uma questão ou revisar cinco cartões de perguntas. São exemplos de recortes, não metas obrigatórias.",
    );
    expect(screen.getByText(/Tente uma questão e confira a resolução/).closest("a")).toBeNull();
    expect(screen.getByText(/não exigem Plus/)).toBeInTheDocument();
    expectNoPremium();
  });

  it("links the home FAQ answer without putting markup in the FAQPage JSON-LD", async () => {
    const { router } = await show("/");
    const summary = screen.getByText("O banco reúne todas as provas do ENEM?");
    const details = summary.closest("details");
    if (!(details instanceof HTMLDetailsElement)) throw new Error("FAQ disclosure missing");
    details.open = true;
    const answer = HOME_FAQ.find(
      ([question]) => question === "O banco reúne todas as provas do ENEM?",
    )?.[1];
    const link = materialLink("questões oficiais do ENEM", "questoes-enem-com-gabarito");
    expect(link.closest("p")).toHaveTextContent(answer ?? "");
    expect(screen.getAllByText(/3\.100\+ questões/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain("600 questões");
    expect(screen.getByText(/Caderno de Erros automático no Plus/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "5 questões do ENEM em ~10 min",
    );
    expect(screen.getByRole("button", { name: "Começar 5 questões grátis" })).toBeInTheDocument();
    expectNoPremium();
    expect(document.body.textContent).not.toMatch(/simulados/i);

    const head = renderToStaticMarkup(
      <RouterContextProvider router={router}>
        <HeadContent />
      </RouterContextProvider>,
    );
    const scripts = [...head.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
      (match) =>
        JSON.parse(match[1] ?? "{}") as {
          "@type"?: string;
          mainEntity?: { acceptedAnswer?: { text?: string } }[];
        },
    );
    const faq = scripts.find((script) => script["@type"] === "FAQPage");
    const texts = faq?.mainEntity?.map((item) => item.acceptedAnswer?.text);
    expect(texts).toEqual(HOME_FAQ.map(([, text]) => text));
    for (const text of texts ?? []) expect(text).not.toMatch(/[<>]/);
  });

  it("titles /premium as Focli Plus", () => {
    expect(headTitles().title).toBe("Focli Plus — Planos e assinatura");
    expect(headTitles("cakto").title).toBe("Focli Plus — Planos e assinatura");
    expect(headTitles("stripe")).toEqual({
      title: "Focli Plus — Planos mensal e anual",
      og: "Focli Plus — Planos mensal e anual",
    });
    expect(headTitles().og).toBe("Focli Plus — Planos e assinatura");
    for (const provider of [undefined, "cakto", "stripe"] as const) {
      const titles = headTitles(provider);
      expect(`${titles.title} ${titles.og}`).not.toContain("Focli Premium");
    }
  });
});

describe("rendered Plus copy", () => {
  it("shows Plus on /premium for guests, free accounts and subscribers", async () => {
    PremiumRoute.options.loader = () => caktoOffers;
    harness.mode = "none";
    await show("/premium");
    expect(screen.getAllByText("Focli Plus").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Focli Plus para revisar seus erros no ENEM",
    );
    expect(screen.getByLabelText("Planos Plus")).toBeInTheDocument();
    expect(screen.getByText("Mais escolhido")).toBeInTheDocument();
    expect(screen.getByText("Melhor custo-benefício")).toBeInTheDocument();
    expect(screen.getAllByText("Comentários disponíveis nas questões").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "suporte@focli.com.br" })).toHaveAttribute(
      "href",
      "mailto:suporte@focli.com.br",
    );
    expect(document.body.textContent).not.toMatch(/Sem anúncios/);
    expect(document.body.textContent).not.toMatch(/Comentários em todas as questões/);
    expect(document.body.textContent).not.toMatch(/simulados/i);
    expect(document.body.textContent).not.toMatch(/Mascote básico/);
    expect(document.body.textContent).not.toMatch(/timer de foco/i);
    fireEvent.click(screen.getByRole("button", { name: /Assinar mensal/ }));
    expect(await screen.findByText("O Plus fica ligado à sua conta.")).toBeInTheDocument();
    expectNoPremium();
    cleanup();

    harness.mode = "user";
    harness.isPremium = false;
    await show("/premium");
    expect(
      screen.getByText("O Plus é liberado após a confirmação do pagamento."),
    ).toBeInTheDocument();
    expectNoPremium();
    cleanup();

    harness.isPremium = true;
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    await show("/premium");
    expect(screen.getAllByRole("button", { name: "Você já é Plus" }).length).toBeGreaterThan(0);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expectNoPremium();
    cleanup();

    PremiumRoute.options.loader = () => ({ provider: "stripe" });
    harness.isPremium = false;
    await show("/premium");
    expect(screen.getByRole("button", { name: /Assinar o Plus/ })).toBeInTheDocument();
    expectNoPremium();
    cleanup();

    harness.isPremium = true;
    await show("/premium");
    expect(screen.getByRole("button", { name: "Você já é Plus" })).toBeInTheDocument();
    expectNoPremium();
  });

  it("shows Plus on pricing and the in-app upsells", async () => {
    const router = routerAt("/");
    await router.load();
    const Page = MascotRoute.options.component;
    const Journeys = JornadasRoute.options.component;
    if (typeof Page !== "function" || typeof Journeys !== "function")
      throw new Error("page missing");
    harness.mode = "user";
    harness.isPremium = false;
    const view = render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <RouterContextProvider router={router}>
          <PricingCards />
          <PricingCards inApp isPremium={false} onSubscribe={() => {}} />
          <PricingCards inApp isPremium onSubscribe={() => {}} />
          <AdvancedStatistics />
          <CustomJourneys />
          <WeeklyPlanning />
          <Journeys />
          <Page />
          <RewardsPanel userId={null} />
        </RouterContextProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/sem Plus e sem/)).toBeInTheDocument();
    expect(screen.getAllByText("Plus", { selector: "p.eyebrow" })).toHaveLength(3);
    expect(screen.getAllByRole("link", { name: "Conhecer o Plus" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Assinar o Plus/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Você já é Plus" })).toBeInTheDocument();
    expect(screen.getByText(/por dia no Plus/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Mascote capivara do Focli" })).toHaveAttribute(
      "src",
      "/mascote-capivara.webp",
    );
    expect(screen.queryByRole("button", { name: "Prévia dourado" })).not.toBeInTheDocument();
    expectNoPremium(view.container);
  });
});
