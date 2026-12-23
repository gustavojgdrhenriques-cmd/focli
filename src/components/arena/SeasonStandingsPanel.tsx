import { useState } from "react";
import { ChevronLeft, ChevronRight, Crown, Medal, ShieldAlert } from "lucide-react";
import { ARENA_NO_SEASON_MESSAGE, ARENA_SIGN_IN_MESSAGE } from "@/lib/arena/types";
import {
  SEASON_STANDINGS_PAGE_SIZE,
  formatSeasonPeriod,
  leagueLabel,
  seasonEligibilityMessages,
  standingZoneForRank,
  zoneBadgeLabel,
} from "@/lib/arena/season-standings";
import { useArenaOverview, useArenaSeasonStandings } from "@/lib/arena/use-arena-data";
import {
  ArenaEmptyState,
  ArenaErrorNotice,
  ArenaSkeleton,
  StatusBadge,
  arenaCard,
} from "./primitives";

export function SeasonStandingsPanel({ userId }: { userId: string | null }) {
  const [offset, setOffset] = useState(0);
  const overview = useArenaOverview(userId);
  const member = overview.result?.data?.member ?? null;
  const seasonName = overview.result?.data?.season?.title ?? null;
  const { loading, result, reload } = useArenaSeasonStandings(userId, null, null, {
    limit: SEASON_STANDINGS_PAGE_SIZE,
    offset,
  });

  if (!userId) {
    return (
      <section
        className={`${arenaCard} min-w-0 p-6`}
        aria-labelledby="arena-season-standings-title"
      >
        <SeasonHeader />
        <ArenaEmptyState
          icon={Crown}
          title="Classificação da temporada"
          description={ARENA_SIGN_IN_MESSAGE}
        />
      </section>
    );
  }

  if (overview.loading || loading) {
    return (
      <section className={arenaCard} aria-labelledby="arena-season-standings-title">
        <div className="p-6 pb-0">
          <SeasonHeader />
        </div>
        <ArenaSkeleton rows={5} />
      </section>
    );
  }

  if (!member) {
    return (
      <section
        className={`${arenaCard} min-w-0 p-6`}
        aria-labelledby="arena-season-standings-title"
      >
        <SeasonHeader />
        <ArenaEmptyState
          icon={Crown}
          title="Sem adesão competitiva"
          description="Entre na Arena com um handle para acompanhar a classificação acumulada da temporada. Não mostramos números fictícios."
        />
      </section>
    );
  }

  if (result?.status === "error" || result?.status === "unavailable") {
    return (
      <section
        className={`${arenaCard} min-w-0 p-6`}
        aria-labelledby="arena-season-standings-title"
      >
        <SeasonHeader />
        <ArenaErrorNotice message={result.message} onRetry={reload} />
      </section>
    );
  }

  const standings = result?.data ?? null;
  if (!standings) {
    return (
      <section
        className={`${arenaCard} min-w-0 p-6`}
        aria-labelledby="arena-season-standings-title"
      >
        <SeasonHeader />
        <ArenaEmptyState
          icon={Crown}
          title={ARENA_NO_SEASON_MESSAGE}
          description="Quando uma temporada oficial estiver ativa, a classificação acumulada da sua liga aparece aqui — separada do ranking semanal."
        />
      </section>
    );
  }

  const myZone = standingZoneForRank(standings.myRank, standings);
  const eligibility = seasonEligibilityMessages(standings);
  const pageStart = standings.offset + 1;
  const pageEnd = standings.offset + standings.rows.length;
  const canPrev = standings.offset > 0;
  const canNext = standings.offset + standings.rows.length < standings.visibleTotal;
  const title = seasonName ?? "Temporada ativa";

  return (
    <section className={`${arenaCard} min-w-0 p-6`} aria-labelledby="arena-season-standings-title">
      <SeasonHeader />
      <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--enem-muted)]">
            {formatSeasonPeriod(standings.startsAt, standings.endsAt)}
          </p>
        </div>
        <StatusBadge tone="mint">Classificação ao vivo</StatusBadge>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sua liga" value={leagueLabel(standings.league)} />
        <Stat
          label="Posição atual"
          value={standings.myRank != null ? `#${standings.myRank}` : "Sem colocação"}
        />
        <Stat
          label="Pontos acumulados"
          value={standings.myPoints != null ? `${standings.myPoints} pts` : "Sem pontos"}
        />
        <Stat label="Participantes na liga" value={String(standings.leagueSize)} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Stat
          label="Vagas de promoção"
          value={
            standings.promotionSlots > 0 ? String(standings.promotionSlots) : "Nenhuma nesta liga"
          }
          tone="mint"
        />
        <Stat
          label="Vagas de rebaixamento"
          value={
            standings.relegationSlots > 0 ? String(standings.relegationSlots) : "Nenhuma nesta liga"
          }
          tone="gold"
        />
      </div>

      {standings.myPoints != null && standings.pointsToEligibility != null && (
        <p className="mt-4 text-sm leading-6 text-[var(--enem-muted)]">
          Mínimo para disputar promoção: {standings.minimumPromotionPoints} pts.
          {standings.pointsToEligibility > 0
            ? ` Faltam ${standings.pointsToEligibility} pontos.`
            : " Você já alcançou o mínimo."}
        </p>
      )}

      <ul className="mt-4 space-y-2" aria-label="Elegibilidade da temporada">
        {eligibility.map((message) => (
          <li
            key={message}
            className="rounded-xl border border-[var(--enem-line)] bg-[var(--enem-soft)] px-4 py-3 text-sm leading-6 text-[var(--enem-muted)]"
          >
            {message}
          </li>
        ))}
      </ul>

      {myZone !== "none" && myZone !== "middle" && (
        <p
          className={`mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-6 ${
            myZone === "promotion"
              ? "bg-mint text-mint-foreground"
              : "bg-peach text-peach-foreground"
          }`}
        >
          {myZone === "promotion" ? (
            <Medal className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          )}
          <span>
            {zoneBadgeLabel(myZone)}. É só uma projeção com base nas vagas atuais — o resultado
            oficial sai no encerramento.
          </span>
        </p>
      )}

      {standings.rows.length === 0 ? (
        <ArenaEmptyState
          icon={Crown}
          title="Ainda sem classificação nesta página"
          description="A temporada está ativa, mas não há linhas para mostrar neste intervalo. Sua posição oficial, se existir, continua acima."
        />
      ) : (
        <ol className="mt-6 divide-y divide-border rounded-xl border border-border">
          {standings.rows.map((row) => {
            const zone = standingZoneForRank(row.rank, standings);
            const isMe = row.userId === userId;
            const zoneLabel = zoneBadgeLabel(zone);
            return (
              <li
                key={`${row.rank}-${row.userId}`}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm ${
                  isMe
                    ? "bg-primary-softer"
                    : zone === "promotion"
                      ? "bg-mint/40"
                      : zone === "relegation"
                        ? "bg-peach/35"
                        : ""
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="w-7 text-center font-display font-semibold text-primary">
                    {row.rank}
                  </span>
                  <span className="truncate font-semibold">@{row.handle}</span>
                  {isMe ? (
                    <span className="text-[0.65rem] font-bold text-primary">você</span>
                  ) : null}
                  {zoneLabel ? (
                    <StatusBadge tone={zone === "promotion" ? "mint" : "peach"}>
                      {zoneLabel}
                    </StatusBadge>
                  ) : null}
                </span>
                <span className="font-display font-semibold">{row.points} pts</span>
              </li>
            );
          })}
        </ol>
      )}

      {standings.myRank != null && !standings.rows.some((row) => row.rank === standings.myRank) && (
        <p className="mt-3 text-sm leading-6 text-[var(--enem-muted)]">
          Sua colocação oficial é #{standings.myRank}
          {standings.myPoints != null ? ` com ${standings.myPoints} pts` : ""}, fora desta página.
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--enem-muted)]">
          {standings.visibleTotal > 0
            ? `Mostrando ${pageStart}–${pageEnd} de ${standings.visibleTotal} na classificação visível`
            : "Nenhum participante visível nesta página"}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="enem-button enem-button-secondary disabled:opacity-50"
            disabled={!canPrev}
            aria-label="Página anterior da classificação"
            onClick={() =>
              setOffset((current) => Math.max(0, current - SEASON_STANDINGS_PAGE_SIZE))
            }
          >
            <ChevronLeft className="h-4 w-4" aria-hidden /> Anterior
          </button>
          <button
            type="button"
            className="enem-button enem-button-secondary disabled:opacity-50"
            disabled={!canNext}
            aria-label="Próxima página da classificação"
            onClick={() => setOffset((current) => current + SEASON_STANDINGS_PAGE_SIZE)}
          >
            Próxima <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}

function SeasonHeader() {
  return (
    <div>
      <p className="enem-kicker">Temporada acumulada</p>
      <h2 id="arena-season-standings-title" className="mt-2 font-display text-lg font-semibold">
        Classificação ao vivo
      </h2>
      <p className="mt-2 text-sm leading-6 text-[var(--enem-muted)]">
        Pontuação da temporada (após adesão, na janela oficial). É distinta do ranking semanal e do
        histórico de temporadas encerradas.
      </p>
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "primary",
}: {
  label: string;
  value: string;
  tone?: "primary" | "mint" | "gold";
}) {
  const map = {
    primary: "border-border bg-[var(--enem-soft)]",
    mint: "border-mint/30 bg-mint/30",
    gold: "border-gold/30 bg-gold/25",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 ${map[tone]}`}>
      <p className="text-xs text-[var(--enem-muted)]">{label}</p>
      <p className="mt-1 font-display text-base font-semibold">{value}</p>
    </div>
  );
}
