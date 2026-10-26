/** Modelos de UI da Arena — alimentados pelos adaptadores dos contratos Codex. */

export type ArenaSection = "inicio" | "ranking" | "ligas" | "amigos" | "duelos" | "recompensas";

export type ArenaLoadState = "idle" | "loading" | "ready" | "empty" | "error" | "unavailable";

export type LeagueId = "bronze" | "prata" | "ouro" | "diamante" | "mestre";

/** Status exibidos após adaptar o DTO do backend (invited→pending, etc.). */
export type DuelStatus = "pending" | "active" | "declined" | "cancelled" | "completed";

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
  currentUserRank: number | null;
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
  myProgressMinutes: number | null;
  opponentProgressMinutes: number | null;
  winnerId?: string | null;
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

export type ArenaOverview = {
  member: ArenaMemberProfile | null;
  competitiveScore: number | null;
  weeklyRank: number | null;
  consistencyLabel: string | null;
  consistencyDays: ConsistencyDay[];
  rankingPreview: RankingEntry[];
  activeDuels: Duel[];
  pendingRequests?: number;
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

export const ARENA_BACKEND_MESSAGE =
  "A Arena visual está pronta. Rankings, amigos, duelos e recompensas serão ligados após a integração com o backend Codex (PR #27).";
