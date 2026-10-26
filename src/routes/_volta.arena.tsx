import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { DuelsPanel } from "@/components/arena/DuelsPanel";
import { EnrollmentPanel } from "@/components/arena/EnrollmentPanel";
import { FriendsPanel } from "@/components/arena/FriendsPanel";
import { LeaguesPanel } from "@/components/arena/LeaguesPanel";
import { OverviewPanel } from "@/components/arena/OverviewPanel";
import { RankingsPanel } from "@/components/arena/RankingsPanel";
import { RewardsPanel } from "@/components/arena/RewardsPanel";
import { ARENA_SECTIONS, isArenaSection } from "@/lib/arena/constants";
import type { ArenaSection } from "@/lib/arena/types";
import { ArenaRefreshProvider, useArenaOverview } from "@/lib/arena/use-arena-data";
import { pageSeo } from "@/lib/seo";
import { useVolta } from "@/lib/volta-store";

export const Route = createFileRoute("/_volta/arena")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { sec?: ArenaSection } => {
    const sec = search["sec"];
    return isArenaSection(sec) ? { sec } : {};
  },
  head: () => ({
    meta: [
      { title: "Arena — Focli" },
      {
        name: "description",
        content: "Seu espaço de evolução: ligas, rankings, amigos, duelos e recompensas de foco.",
      },
      { property: "og:title", content: "Arena — Focli" },
      {
        property: "og:description",
        content: "O foco fica melhor quando evoluímos juntos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/arena").meta,
    ],
    links: pageSeo("/arena").links,
  }),
  component: ArenaPage,
});

function ArenaPage() {
  return (
    <ArenaRefreshProvider>
      <ArenaPageBody />
    </ArenaRefreshProvider>
  );
}

function ArenaPageBody() {
  const { sec } = Route.useSearch();
  const navigate = Route.useNavigate();
  const section: ArenaSection = sec ?? "inicio";
  const { mode, state, session } = useVolta();
  const name = state.profile.display_name || "Você";
  const isAccount = mode === "user";
  const userId = isAccount ? (session?.user.id ?? null) : null;
  const overview = useArenaOverview(userId);
  const member = overview.result?.data?.member ?? null;

  const goTo = (next: ArenaSection) => {
    void navigate({
      to: "/arena",
      search: next === "inicio" ? {} : { sec: next },
    });
  };

  return (
    <div className="space-y-7 pb-7">
      <header>
        <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.17em] text-primary">
          Espaço competitivo
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight md:text-4xl">
          A Arena é sua!
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Um lugar para evoluir no seu ritmo e celebrar cada conquista — com a identidade acolhedora
          do Focli.
        </p>
      </header>

      <EnrollmentPanel isAccount={isAccount} member={member} />

      <nav
        aria-label="Seções da Arena"
        className="flex gap-2 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ARENA_SECTIONS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => goTo(id)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? "border-primary/20 bg-primary-soft text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-primary-softer"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </button>
          );
        })}
      </nav>

      {!isAccount && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-primary-softer p-4">
          <p className="text-xs leading-5 text-muted-foreground">
            Entre na sua conta para participar da Arena. O modo visitante não participa de rankings
            ou desafios sociais.
          </p>
          <Link to="/entrar" className="btn-primary min-h-11 px-4 py-2.5 text-xs">
            Entrar <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {section === "inicio" && (
        <OverviewPanel userId={userId} displayName={name} onNavigate={goTo} />
      )}
      {section === "ranking" && <RankingsPanel userId={userId} displayName={name} />}
      {section === "ligas" && <LeaguesPanel userId={userId} />}
      {section === "amigos" && <FriendsPanel userId={userId} />}
      {section === "duelos" && <DuelsPanel userId={userId} />}
      {section === "recompensas" && <RewardsPanel userId={userId} />}

      <p className="flex items-center gap-2 border-t border-border pt-5 text-[0.7rem] text-subtle">
        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Interface fiel ao Figma Arena 2.0. Rankings, amigos, duelos e recompensas usam as funções
        autenticadas da Arena. Visitantes não participam e esta tela não abre temporada.
      </p>
    </div>
  );
}
