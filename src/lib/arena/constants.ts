import type { ArenaSection, LeagueDefinition, RewardItem } from "./types";
import { Crown, Gift, Sparkles, Swords, Trophy, Users, type LucideIcon } from "lucide-react";

export { ARENA_BACKEND_MESSAGE } from "./types";

export const ARENA_SECTIONS: {
  id: ArenaSection;
  label: string;
  short: string;
  icon: LucideIcon;
}[] = [
  { id: "inicio", label: "Visão geral", short: "Início", icon: Sparkles },
  { id: "ranking", label: "Rankings", short: "Ranking", icon: Trophy },
  { id: "ligas", label: "Ligas e temporadas", short: "Ligas", icon: Crown },
  { id: "amigos", label: "Amigos", short: "Amigos", icon: Users },
  { id: "duelos", label: "Duelos", short: "Duelos", icon: Swords },
  { id: "recompensas", label: "Recompensas", short: "Prêmios", icon: Gift },
];

export const LEAGUE_DEFINITIONS: LeagueDefinition[] = [
  {
    id: "bronze",
    label: "Bronze",
    description: "O primeiro capítulo da sua evolução competitiva.",
  },
  {
    id: "prata",
    label: "Prata",
    description: "Constância começa a aparecer no placar.",
  },
  {
    id: "ouro",
    label: "Ouro",
    description: "Foco consistente e metas cumpridas.",
  },
  {
    id: "diamante",
    label: "Diamante",
    description: "Quase no topo — ritmo firme e saudável.",
  },
  {
    id: "mestre",
    label: "Mestre",
    description: "O ápice da temporada, com reconhecimento especial.",
  },
];

export const LEAGUE_TONE: Record<
  LeagueDefinition["id"],
  "peach" | "muted" | "gold" | "primary" | "rose"
> = {
  bronze: "peach",
  prata: "muted",
  ouro: "gold",
  diamante: "primary",
  mestre: "rose",
};

/** Quatro recompensas cosméticas reais do contrato backend. */
export const REAL_REWARD_CATALOG: Omit<RewardItem, "unlocked" | "grantedAt">[] = [
  {
    id: "first_validated_focus",
    kind: "medal",
    title: "Primeiro foco",
    description: "Conclua sua primeira sessão de foco competitivo validada.",
    unlockRule: "1 evento em focus_competitive_events",
    source: "v1",
  },
  {
    id: "seven_distinct_days",
    kind: "title",
    title: "Sete dias de presença",
    description: "Acumule sete dias distintos com foco validado.",
    unlockRule: "7 dias distintos com evento competitivo",
    source: "v1",
  },
  {
    id: "first_duel_win",
    kind: "medal",
    title: "Primeira vitória",
    description: "Vença seu primeiro duelo de foco.",
    unlockRule: "1 duelo concluído com você como vencedor",
    source: "v1",
  },
  {
    id: "first_league_promotion",
    kind: "cosmetic",
    title: "Primeira promoção",
    description: "Seja promovido de liga ao encerrar uma temporada.",
    unlockRule: "1 movimento promoted no fechamento de temporada",
    source: "v1",
  },
];

/** Propostas para versões futuras — não fazem parte do inventário V1. */
export const FUTURE_REWARDS_LOCKED: RewardItem[] = [
  {
    id: "constancia-streak",
    kind: "medal",
    title: "Constância",
    description: "Proposta futura: sequência contínua de dias elegíveis.",
    unlocked: false,
    unlockRule: "Ainda não implementada no backend",
    source: "future",
  },
  {
    id: "duelista-cinco",
    kind: "title",
    title: "Duelista",
    description: "Proposta futura: concluir cinco duelos com sucesso.",
    unlocked: false,
    unlockRule: "Ainda não implementada no backend",
    source: "future",
  },
  {
    id: "rumo-ouro",
    kind: "medal",
    title: "Rumo ao Ouro",
    description: "Proposta futura: alcançar a liga Ouro.",
    unlocked: false,
    unlockRule: "Ainda não implementada no backend",
    source: "future",
  },
  {
    id: "mestre-foco-30h",
    kind: "season",
    title: "Mestre do Foco",
    description: "Proposta futura: 30 horas elegíveis na temporada.",
    unlocked: false,
    unlockRule: "Ainda não implementada no backend",
    source: "future",
  },
];

export function isArenaSection(value: unknown): value is ArenaSection {
  return typeof value === "string" && ARENA_SECTIONS.some((section) => section.id === value);
}

export function leagueToneClass(id: LeagueDefinition["id"] | "muted" | undefined): string {
  if (!id || id === "muted") return "bg-muted text-muted-foreground";
  const tone = LEAGUE_TONE[id];
  if (tone === "peach") return "bg-peach text-peach-foreground";
  if (tone === "gold") return "bg-gold text-gold-foreground";
  if (tone === "primary") return "bg-primary-soft text-primary";
  if (tone === "rose")
    return "bg-[color-mix(in_oklch,var(--primary-soft)_70%,oklch(0.94_0.04_350))] text-[oklch(0.48_0.12_350)]";
  return "bg-muted text-muted-foreground";
}

export const HANDLE_PATTERN = /^[a-z0-9_]{3,20}$/;
