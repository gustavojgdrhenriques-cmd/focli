import type { ArenaSeasonStandings } from "./contracts";
import { LEAGUE_DEFINITIONS } from "./constants";
import type { LeagueId } from "./types";

export type StandingZone = "promotion" | "relegation" | "middle" | "none";

/** Usa só os totais devolvidos pelo backend — não recalcula faixas no navegador. */
export function standingZoneForRank(
  rank: number | null | undefined,
  standings: Pick<ArenaSeasonStandings, "leagueSize" | "promotionSlots" | "relegationSlots">,
): StandingZone {
  if (rank == null || rank < 1 || standings.leagueSize <= 0) return "none";
  if (standings.promotionSlots > 0 && rank <= standings.promotionSlots) return "promotion";
  if (standings.relegationSlots > 0 && rank > standings.leagueSize - standings.relegationSlots) {
    return "relegation";
  }
  return "middle";
}

export function leagueLabel(id: LeagueId | string): string {
  return LEAGUE_DEFINITIONS.find((item) => item.id === id)?.label ?? id;
}

export function formatSeasonPeriod(startsAt: string, endsAt: string): string {
  const start = formatUtcDate(startsAt);
  const end = formatUtcDate(endsAt);
  if (!start || !end) return "Período oficial em UTC";
  return `${start} → ${end} (UTC)`;
}

function formatUtcDate(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Textos de elegibilidade. `pointsToEligibility` e as vagas vêm do servidor.
 * Nunca promete promoção definitiva.
 */
export function seasonEligibilityMessages(
  standings: Pick<
    ArenaSeasonStandings,
    | "pointsToEligibility"
    | "myPoints"
    | "minimumPromotionPoints"
    | "promotionSlots"
    | "relegationSlots"
  >,
): string[] {
  const messages: string[] = [];
  if (standings.pointsToEligibility != null && standings.pointsToEligibility > 0) {
    messages.push(`Faltam ${standings.pointsToEligibility} pontos para ficar elegível à promoção`);
  } else if (standings.myPoints != null && standings.myPoints >= standings.minimumPromotionPoints) {
    if (standings.promotionSlots > 0) {
      messages.push("Você atingiu o mínimo de pontos para disputar uma vaga");
    } else {
      messages.push(
        "Você atingiu o mínimo de pontos. Nesta liga não há vagas de promoção nesta temporada.",
      );
    }
  }
  messages.push("A posição ainda pode mudar até o encerramento da temporada.");
  return messages;
}

export function zoneBadgeLabel(zone: StandingZone): string | null {
  if (zone === "promotion") return "Projeção de promoção";
  if (zone === "relegation") return "Projeção de rebaixamento";
  return null;
}

export const SEASON_STANDINGS_PAGE_SIZE = 20;
