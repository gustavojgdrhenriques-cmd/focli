import { CalendarDays, Medal } from "lucide-react";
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
    <div className="min-w-0 space-y-5">
      <section className={`${arenaCard} relative min-w-0 overflow-hidden p-6 sm:p-7 sm:pr-24`}>
        <p className="enem-kicker">Temporadas</p>
        <h2 className="mt-3 max-w-[calc(100%-0.5rem)] font-display text-2xl font-semibold">
          Sua evolução tem capítulos.
        </h2>
        <p className="mt-3 max-w-lg text-sm leading-6 text-[var(--enem-muted)]">
          {seasonNotice ??
            "A temporada ativa usa a regra publicada no servidor. A promoção só acontece no encerramento oficial."}
        </p>
        <CalendarDays
          className="pointer-events-none absolute right-5 top-5 hidden h-12 w-12 text-[var(--enem-line)] sm:block sm:h-16 sm:w-16"
          aria-hidden
        />
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {leagues.map((league) => (
          <article
            key={league.id}
            className={`${arenaCard} flex min-w-0 flex-col items-center p-6 text-center`}
          >
            <span
              className={`grid h-16 w-16 place-items-center rounded-full ${leagueToneClass(league.id)}`}
            >
              <Medal className="h-8 w-8" aria-hidden />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold">{league.label}</h3>
            <p className="mt-2 text-xs leading-5 text-[var(--enem-muted)]">{league.description}</p>
            <div className="mt-4">
              <StatusBadge>
                {progress?.leagueId === league.id ? "Sua liga atual" : "Liga do contrato"}
              </StatusBadge>
            </div>
          </article>
        ))}
      </div>

      <section className={`${arenaCard} min-w-0 p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">
              {season?.title ?? "Nenhuma temporada carregada"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--enem-muted)]">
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
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs text-[var(--enem-muted)]">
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
            <progress
              className="enem-mission-progress"
              value={ratio}
              max={100}
              aria-label="Progresso competitivo"
            />
          ) : (
            <p className="text-sm leading-6 text-[var(--enem-muted)]">
              Os minutos acima são do ranking semanal. A classificação acumulada da temporada está
              no painel seguinte e usa os pontos oficiais do backend.
            </p>
          )}
        </div>
      </section>

      <SeasonStandingsPanel userId={userId} />

      <section className={`${arenaCard} min-w-0 p-6`}>
        <h2 className="font-display text-lg font-semibold">Histórico de temporadas encerradas</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--enem-muted)]">
          Resultados oficiais após o fechamento. Diferente da classificação ao vivo e do ranking
          semanal.
        </p>
        {history.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-[var(--enem-muted)]">
            Nenhuma temporada concluída no seu histórico. O servidor ainda não devolve uma lista de
            temporadas anteriores além do último resultado disponível.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {history.map((item) => (
              <li key={item.id} className="rounded-xl border border-border px-4 py-3 text-sm">
                <p className="font-semibold">{item.title}</p>
                <p className="text-xs text-[var(--enem-muted)]">{item.rewardsSummary}</p>
              </li>
            ))}
          </ul>
        )}
        {standings.length > 0 && (
          <ol className="mt-4 divide-y divide-border rounded-xl border border-border">
            {standings.map((row) => (
              <li
                key={`${row.rank}-${row.handle}`}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span className="min-w-0 break-words">
                  {row.rank}. @{row.handle}
                  {row.isCurrentUser ? " · você" : ""}
                </span>
                <span className="shrink-0 text-xs text-[var(--enem-muted)]">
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
