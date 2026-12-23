import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronRight,
  Flame,
  Heart,
  Medal,
  Swords,
  Target,
  Trophy,
} from "lucide-react";
import { Mascot } from "@/components/volta/Mascot";
import type { ArenaSection } from "@/lib/arena/types";
import { useArenaOverview } from "@/lib/arena/use-arena-data";
import {
  ArenaEmptyState,
  ArenaErrorNotice,
  ArenaInfoTile,
  ArenaSkeleton,
  ConsistencyGrid,
  arenaCard,
} from "./primitives";

export function OverviewPanel({
  userId,
  displayName,
  onNavigate,
}: {
  userId: string | null;
  displayName: string;
  onNavigate: (section: ArenaSection) => void;
}) {
  const { loading, result } = useArenaOverview(userId);

  if (loading) {
    return (
      <div className={`${arenaCard}`}>
        <ArenaSkeleton rows={5} />
      </div>
    );
  }

  if (result?.status === "error") {
    return <ArenaErrorNotice message={result.message} />;
  }

  const data = result?.data;
  const scoreLabel = data?.competitiveScore != null ? `${data.competitiveScore} min` : "Sem adesão";
  const rankLabel =
    data?.weeklyRank != null
      ? `#${data.weeklyRank}`
      : data?.member
        ? "Sem colocação"
        : "Sem adesão";
  const consistencyLabel = data?.consistencyLabel ?? "Sem série nesta versão";

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="enem-card relative overflow-hidden p-5 sm:min-h-[260px] sm:p-9">
          <span className="inline-flex rounded-full bg-card px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-primary">
            ✦ Arena Focli
          </span>
          <h2 className="relative z-[1] mt-6 max-w-[440px] font-display text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">
            A prática fica melhor
            <br />
            <span className="text-primary">quando evoluímos juntos.</span>
          </h2>
          <p className="relative z-[1] mt-3 max-w-[330px] break-words text-sm leading-relaxed text-muted-foreground">
            Pequenos passos, grandes vitórias. Responda a próxima questão com o mascote do Focli,{" "}
            {displayName}.
          </p>
          <Link
            to="/questoes"
            className="btn-primary relative z-[1] mt-5 min-h-11 px-5 py-3 text-xs"
          >
            Praticar questões <ArrowRight className="h-4 w-4" />
          </Link>
          <Mascot
            stage={2}
            float={false}
            alt=""
            className="pointer-events-none absolute -bottom-10 right-1 hidden w-[190px] opacity-70 sm:block xl:w-[230px]"
          />
        </section>

        <section className={`${arenaCard} flex flex-col justify-between p-6`}>
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1.5 text-[0.65rem] font-bold text-gold-foreground">
              <Medal className="h-3.5 w-3.5" aria-hidden /> Sua próxima liga
            </span>
            <h2 className="mt-5 font-display text-2xl font-extrabold">Uma conquista por vez</h2>
            <p className="mt-3 text-xs leading-6 text-muted-foreground">
              {data?.member
                ? `Liga ${data.member.leagueId}. A promoção acontece no encerramento da temporada.`
                : "Sua liga aparece depois da adesão. Não mostramos placares fictícios."}
              {data?.season ? "" : " Não há temporada ativa."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("ligas")}
            className="mt-6 flex min-h-11 items-center justify-between text-left text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Conhecer as ligas <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <ArenaInfoTile icon={Target} label="Pontos na semana" value={scoreLabel} />
        <ArenaInfoTile
          icon={Flame}
          label="Constância competitiva"
          value={consistencyLabel}
          tone="mint"
        />
        <ArenaInfoTile icon={Trophy} label="Posição semanal" value={rankLabel} tone="gold" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className={arenaCard}>
          <div className="flex flex-wrap items-start justify-between gap-3 p-4 pb-0 sm:p-6 sm:pb-0">
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight">
                Ranking da semana
              </h2>
              <p className="mt-2 text-xs text-muted-foreground">
                Pontos novos vêm de questões respondidas. O histórico de foco validado continua no
                placar.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("ranking")}
              className="min-h-11 text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver ranking <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
            </button>
          </div>
          {data?.rankingPreview?.length ? (
            <ol className="divide-y divide-border p-2">
              {data.rankingPreview.map((entry) => (
                <li
                  key={entry.user.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                      {entry.rank}
                    </span>
                    <span className="min-w-0 break-words">{entry.user.displayName}</span>
                  </span>
                  <span className="shrink-0 font-display font-bold">{entry.score}</span>
                </li>
              ))}
            </ol>
          ) : (
            <ArenaEmptyState
              icon={Trophy}
              title="Seu pódio está sendo preparado"
              description="As colocações só aparecerão com pontuação competitiva verificada. Não exibimos participantes fictícios."
              actionToFocus
            />
          )}
        </section>

        <div className="space-y-5">
          <section className={`${arenaCard} p-4 sm:p-6`}>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-peach text-peach-foreground">
              <Swords className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-display text-lg font-extrabold">Duelo de foco</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              Desafie amigos para uma meta de foco — sem apostas, só evolução.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("duelos")}
              className="mt-5 min-h-11 text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Conhecer duelos <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
            </button>
          </section>

          <section className={`${arenaCard} p-4 sm:p-6`}>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-mint-foreground">
              <Heart className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-display text-lg font-extrabold">Crescer em companhia</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              Convites e amizades ficam nesta Arena, só com quem aceitou ser encontrado.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("amigos")}
              className="mt-5 min-h-11 text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver amigos <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
            </button>
          </section>

          <section className={`${arenaCard} p-4 sm:p-6`}>
            <h2 className="font-display text-base font-extrabold">Constância</h2>
            <p className="mt-2 text-xs text-muted-foreground">
              Grade de presença competitiva — preenchida só com eventos validados.
            </p>
            <div className="mt-4">
              <ConsistencyGrid days={data?.consistencyDays ?? []} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
