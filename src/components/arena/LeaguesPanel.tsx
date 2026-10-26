import { CalendarDays, Medal } from "lucide-react";
import { Bar } from "@/components/volta/ui";
import { useArenaLeagues } from "@/lib/arena/use-arena-data";
import { leagueToneClass } from "@/lib/arena/constants";
import { ArenaErrorNotice, ArenaSkeleton, StatusBadge, arenaCard } from "./primitives";

export function LeaguesPanel({ userId }: { userId: string | null }) {
  const { loading, result } = useArenaLeagues(userId);

  if (loading) {
    return (
      <div className={arenaCard}>
        <ArenaSkeleton rows={4} />
      </div>
    );
  }

  if (result?.status === "error" || result?.status === "unavailable") {
    return <ArenaErrorNotice message={result.message} />;
  }

  const leagues = result?.data?.leagues ?? [];
  const progress = result?.data?.progress;
  const season = result?.data?.season;
  const history = result?.data?.history ?? [];
  const ratio =
    progress?.progressRatio != null
      ? Math.round(Math.min(1, Math.max(0, progress.progressRatio)) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[1.7rem] border border-primary/10 bg-primary-soft p-7">
        <span className="text-[0.65rem] font-extrabold uppercase tracking-[0.17em] text-primary">
          Temporadas
        </span>
        <h2 className="mt-3 font-display text-2xl font-extrabold">Sua evolução tem capítulos.</h2>
        <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
          Cada temporada terá metas, promoção e reconhecimento. As datas e as regras serão
          divulgadas antes da estreia — sem rankings improvisados.
        </p>
        <CalendarDays className="absolute right-7 top-7 h-16 w-16 text-primary/15" aria-hidden />
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {leagues.map((league) => (
          <article
            key={league.id}
            className={`${arenaCard} flex flex-col items-center p-6 text-center`}
          >
            <span
              className={`grid h-16 w-16 place-items-center rounded-full ${leagueToneClass(league.id)}`}
            >
              <Medal className="h-8 w-8" aria-hidden />
            </span>
            <h3 className="mt-4 font-display text-base font-bold">{league.label}</h3>
            <p className="mt-2 text-[0.65rem] leading-5 text-muted-foreground">
              {league.description}
            </p>
            <div className="mt-4">
              <StatusBadge>
                {progress?.leagueId === league.id ? "Sua liga atual" : "Liga planejada"}
              </StatusBadge>
            </div>
          </article>
        ))}
      </div>

      <section className={`${arenaCard} p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold">
              {season?.title ?? "Temporada inaugural"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {season?.rewardsSummary ??
                "Classificações, critérios de promoção, duração e recompensas serão publicados de forma transparente antes da abertura."}
            </p>
          </div>
          <StatusBadge tone="primary">Em preparação</StatusBadge>
        </div>
        <div className="mt-6">
          <div className="mb-2 flex justify-between text-[0.7rem] text-muted-foreground">
            <span>Progresso competitivo</span>
            <span>{progress?.score != null ? `${progress.score} pts` : "Aguardando dados"}</span>
          </div>
          <Bar value={ratio} max={100} />
        </div>
      </section>

      <section className={`${arenaCard} p-6`}>
        <h2 className="font-display text-lg font-extrabold">Histórico de temporadas</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Nenhuma temporada concluída ainda. O histórico aparecerá aqui após a primeira temporada
            oficial.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {history.map((item) => (
              <li key={item.id} className="rounded-xl border border-border px-4 py-3 text-sm">
                <p className="font-semibold">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.rewardsSummary}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
