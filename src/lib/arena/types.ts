/** Modelos de UI da Arena — alimentados pelos adaptadores dos contratos Codex. */

export type ArenaSection = "inicio" | "ranking" | "ligas" | "amigos" | "duelos" | "recompensas";

export type ArenaLoadState = "idle" | "loading" | "ready" | "empty" | "error" | "unavailable";

export type LeagueId = "bronze" | "prata" | "ouro" | "diamante" | "mestre";

/** Status exibidos após adaptar o DTO do backend (`invited` → `pending`). */
export type DuelStatus = "pending" | "active" | "declined" | "expired" | "cancelled" | "completed";

export type FriendRequestStatus = "incoming" | "outgoing" | "accepted";

/** Escopos reais do ranking semanal (backend). Não há ranking histórico global separado. */
export type RankingScope = "global" | "friends" | "league";

export type ArenaUserSummary = {
  id: string;
  displayName: string;
  avatarTone?: "primary" | "mint" | "gold" | "peach";
  leagueId?: LeagueId;
};

export type ArenaMemberProfile = {
  handle: string;
  leagueId: LeagueId;
  discoverable: boolean;
  rankedVisible: boolean;
  allowDuels: boolean;
};

export type RankingEntry = {
  rank: number;
  user: ArenaUserSummary;
  score: number;
  minutes?: number;
  isCurrentUser?: boolean;
};

export type RankingBoard = {
  scope: RankingScope;
  week?: string;
  entries: RankingEntry[];
  /** Posição oficial, inclusive quando o usuário não está na página carregada. */
  currentUserRank: number | null;
  total: number;
};

export type LeagueDefinition = {
  id: LeagueId;
  label: string;
  description: string;
};

export type SeasonInfo = {
  id: string;
  title: string;
  startsAt: string | null;
  endsAt: string | null;
  rewardsSummary: string;
  status?: "active" | "closed";
};

export type CompetitiveProgress = {
  leagueId: LeagueId | null;
  score: number | null;
  nextLeagueId: LeagueId | null;
  progressRatio: number | null;
};

export type FriendRelation = {
  id: string;
  user: ArenaUserSummary;
  status: FriendRequestStatus;
};

export type Duel = {
  id: string;
  opponent: ArenaUserSummary;
  goalMinutes: number;
  durationHours?: number;
  deadlineAt: string | null;
  invitedAt?: string;
  status: DuelStatus;
  /** Minutos confirmados. `null` ainda não é um placar — não tratar como zero. */
  myProgressMinutes: number | null;
  opponentProgressMinutes: number | null;
  winnerId?: string | null;
  awaitingMyResponse: boolean;
  canCancel: boolean;
};

export type RewardKind = "medal" | "title" | "inventory" | "season" | "cosmetic";

export type RewardItem = {
  id: string;
  kind: RewardKind;
  title: string;
  description: string;
  unlocked: boolean;
  unlockRule: string;
  grantedAt?: string | null;
  source: "v1" | "future";
};

export type ConsistencyDay = {
  date: string;
  active: boolean;
};

export type SeasonStanding = {
  rank: number;
  handle: string;
  points: number;
  movement: "promoted" | "retained" | "relegated";
  isCurrentUser: boolean;
};

export type ArenaLeaguesData = {
  leagues: LeagueDefinition[];
  progress: CompetitiveProgress;
  season: SeasonInfo | null;
  history: SeasonInfo[];
  seasonNotice: string | null;
  standings: SeasonStanding[];
};

export type ArenaOverview = {
  member: ArenaMemberProfile | null;
  competitiveScore: number | null;
  weeklyRank: number | null;
  consistencyLabel: string | null;
  consistencyDays: ConsistencyDay[];
  rankingPreview: RankingEntry[];
  activeDuels: Duel[];
  pendingRequests?: number;
  rankingMessage?: string | null;
  progress: CompetitiveProgress;
  season: SeasonInfo | null;
};

export type ArenaEnrollmentInput = {
  handle: string;
  discoverable: boolean;
  rankedVisible: boolean;
  allowDuels: boolean;
};

export type ArenaResult<T> =
  | { status: "unavailable"; message: string; data: null }
  | { status: "error"; message: string; data: null }
  | { status: "empty"; message: string; data: T }
  | { status: "ready"; message?: string; data: T };

export const ARENA_SIGN_IN_MESSAGE = "Entre na sua conta para participar da Arena.";

export const ARENA_NO_SEASON_MESSAGE = "Não há temporada ativa.";

export const ARENA_BACKEND_MESSAGE = "Ainda não há dados competitivos para mostrar.";
