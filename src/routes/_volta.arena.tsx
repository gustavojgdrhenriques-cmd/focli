import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardList, RefreshCw } from "lucide-react";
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
import { EnemHeading } from "@/components/enem/ui";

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
      <EnemHeading
        label="Espaço competitivo"
        title="A Arena é sua!"
        description="Acompanhe seu progresso no ranking, explore as ligas e desafie seus amigos."
      />

      <EnrollmentPanel isAccount={isAccount} member={member} />

      <nav aria-label="Seções da Arena" className="flex flex-wrap gap-2">
        {ARENA_SECTIONS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => goTo(id)}
              aria-current={active ? "page" : undefined}
              aria-pressed={active}
              className="enem-filter-pill inline-flex max-w-full items-center gap-2"
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </button>
          );
        })}
      </nav>

      {!isAccount && (
        <div className="flex flex-wrap items-center justify-between gap-3 enem-card p-4">
          <p className="text-xs leading-5 text-muted-foreground">
            Entre na sua conta para participar da Arena. O modo visitante não participa de rankings
            ou desafios sociais.
          </p>
          <Link to="/entrar" className="enem-button">
            Entrar <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {section === "inicio" && (
        <>
          <section className="enem-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="min-w-0 space-y-1">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                <ClipboardList size={19} aria-hidden />
                Treino pessoal para o ENEM
              </h2>
              <p className="text-sm text-muted-foreground">
                Escolha matérias e pratique com um simulado no seu ritmo.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/questoes"
                search={{ sessao: "missao" }}
                className="enem-button enem-button-secondary"
              >
                Praticar missão do dia
              </Link>
              <Link to="/simulados" className="enem-button enem-button-secondary">
                Montar simulado <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          </section>
          {isAccount && (
            <button
              type="button"
              className="enem-button enem-button-secondary"
              disabled={overview.loading}
              onClick={overview.reload}
            >
              <RefreshCw size={16} aria-hidden />
              {overview.loading ? "Atualizando Arena…" : "Atualizar Arena"}
            </button>
          )}
          <OverviewPanel userId={userId} displayName={name} onNavigate={goTo} />
        </>
      )}
      {section === "ranking" && <RankingsPanel userId={userId} displayName={name} />}
      {section === "ligas" && <LeaguesPanel userId={userId} />}
      {section === "amigos" && <FriendsPanel userId={userId} />}
      {section === "duelos" && <DuelsPanel userId={userId} />}
      {section === "recompensas" && <RewardsPanel userId={userId} />}
    </div>
  );
}
