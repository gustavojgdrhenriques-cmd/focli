import type { ArenaSection, LeagueDefinition } from "./types";
import { Crown, Gift, Sparkles, Swords, Trophy, Users, type LucideIcon } from "lucide-react";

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
    id: "platina",
    label: "Platina",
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
  platina: "primary",
  mestre: "rose",
};

export const REWARD_CATALOG_PLACEHOLDER = [
  {
    id: "constancia",
    kind: "medal" as const,
    title: "Constância",
    description: "Complete sete dias de foco elegível na temporada.",
    unlockRule: "7 dias com sessão competitiva validada",
  },
  {
    id: "duelista",
    kind: "title" as const,
    title: "Duelista",
    description: "Conclua cinco duelos de foco com sucesso.",
    unlockRule: "5 duelos concluídos",
  },
  {
    id: "rumo-ouro",
    kind: "medal" as const,
    title: "Rumo ao Ouro",
    description: "Alcance a liga Ouro em uma temporada.",
    unlockRule: "Promoção para Ouro",
  },
  {
    id: "sempre-perto",
    kind: "inventory" as const,
    title: "Sempre por perto",
    description: "Crie três amizades na Arena.",
    unlockRule: "3 amizades aceitas",
  },
  {
    id: "platina",
    kind: "medal" as const,
    title: "Brilho de Platina",
    description: "Alcance a liga Platina.",
    unlockRule: "Promoção para Platina",
  },
  {
    id: "mestre-foco",
    kind: "season" as const,
    title: "Mestre do Foco",
    description: "Registre 30 horas elegíveis na temporada.",
    unlockRule: "30h competitivas validadas",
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
