import { CalendarDays, Medal } from "lucide-react";
import { Bar } from "@/components/volta/ui";
import { leagueToneClass } from "@/lib/arena/constants";
import { ARENA_NO_SEASON_MESSAGE } from "@/lib/arena/types";
import { useArenaLeagues } from "@/lib/arena/use-arena-data";
import { SeasonStandingsPanel } from "./SeasonStandingsPanel";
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
  const standings = result?.data?.standings ?? [];
  const seasonNotice = result?.data?.seasonNotice ?? result?.message ?? null;
  const ratio =
    progress?.progressRatio != null
      ? Math.round(Math.min(1, Math.max(0, progress.progressRatio)) * 100)
      : null;
  const nextLeague = leagues.find((league) => league.id === progress?.nextLeagueId);

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[1.7rem] border border-primary/10 bg-primary-soft p-7">
        <span className="text-[0.65rem] font-extrabold uppercase tracking-[0.17em] text-primary">
          Temporadas
        </span>
        <h2 className="mt-3 font-display text-2xl font-extrabold">Sua evolução tem capítulos.</h2>
        <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
          {seasonNotice ??
            "A temporada ativa usa a regra publicada no servidor. A promoção só acontece no encerramento oficial."}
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
                {progress?.leagueId === league.id ? "Sua liga atual" : "Liga do contrato"}
              </StatusBadge>
            </div>
          </article>
        ))}
      </div>

      <section className={`${arenaCard} p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold">
              {season?.title ?? "Nenhuma temporada carregada"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {season?.rewardsSummary ??
                "Quando uma temporada for ativada por uma operação autorizada, as regras e as datas aparecem aqui."}
            </p>
          </div>
          <StatusBadge tone={season?.status === "active" ? "mint" : "gold"}>
            {season?.status === "active"
              ? "Temporada ativa"
              : season?.status === "closed"
                ? "Temporada encerrada"
                : ARENA_NO_SEASON_MESSAGE}
          </StatusBadge>
        </div>
        <div className="mt-6">
          <div className="mb-2 flex justify-between text-[0.7rem] text-muted-foreground">
            <span>
              {nextLeague ? `Próxima liga da escada: ${nextLeague.label}` : "Progresso competitivo"}
            </span>
            <span>
              {progress?.score != null
                ? `${progress.score} min no ranking semanal`
                : "Sem pontuação semanal"}
            </span>
          </div>
          {ratio != null ? (
            <Bar value={ratio} max={100} />
          ) : (
            <p className="text-xs leading-6 text-muted-foreground">
              Os minutos acima são do ranking semanal. A classificação acumulada da temporada está
              no painel seguinte e usa os pontos oficiais do backend.
            </p>
          )}
        </div>
      </section>

      <SeasonStandingsPanel userId={userId} />

      <section className={`${arenaCard} p-6`}>
        <h2 className="font-display text-lg font-extrabold">Histórico de temporadas encerradas</h2>
        <p className="mt-2 text-xs leading-6 text-muted-foreground">
          Resultados oficiais após o fechamento. Diferente da classificação ao vivo e do ranking
          semanal.
        </p>
        {history.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Nenhuma temporada concluída no seu histórico. O servidor ainda não devolve uma lista de
            temporadas anteriores além do último resultado disponível.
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
        {standings.length > 0 && (
          <ol className="mt-4 divide-y divide-border rounded-2xl border border-border">
            {standings.map((row) => (
              <li
                key={`${row.rank}-${row.handle}`}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <span>
                  {row.rank}. @{row.handle}
                  {row.isCurrentUser ? " · você" : ""}
                </span>
                <span className="text-xs text-muted-foreground">
                  {row.points} pts · {row.movement}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
