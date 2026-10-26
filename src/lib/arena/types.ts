/** Contratos de UI da Arena — alinhados ao futuro backend Codex. */

export type ArenaSection = "inicio" | "ranking" | "ligas" | "amigos" | "duelos" | "recompensas";

export type ArenaLoadState = "idle" | "loading" | "ready" | "empty" | "error" | "unavailable";

export type LeagueId = "bronze" | "prata" | "ouro" | "platina" | "mestre";

export type DuelStatus = "pending" | "accepted" | "declined" | "expired" | "active" | "completed";

export type FriendRequestStatus = "incoming" | "outgoing" | "accepted";

export type ArenaUserSummary = {
  id: string;
  displayName: string;
  avatarTone?: "primary" | "mint" | "gold" | "peach";
  leagueId?: LeagueId;
};

export type RankingEntry = {
  rank: number;
  user: ArenaUserSummary;
  score: number;
  isCurrentUser?: boolean;
};

export type RankingBoard = {
  scope: "weekly" | "global" | "friends" | "league";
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
  deadlineAt: string | null;
  status: DuelStatus;
  myProgressMinutes: number | null;
  opponentProgressMinutes: number | null;
};

export type RewardKind = "medal" | "title" | "inventory" | "season";

export type RewardItem = {
  id: string;
  kind: RewardKind;
  title: string;
  description: string;
  unlocked: boolean;
  unlockRule: string;
};

export type ConsistencyDay = {
  date: string;
  active: boolean;
};

export type ArenaOverview = {
  competitiveScore: number | null;
  weeklyRank: number | null;
  consistencyLabel: string | null;
  consistencyDays: ConsistencyDay[];
  rankingPreview: RankingEntry[];
  activeDuels: Duel[];
  progress: CompetitiveProgress;
  season: SeasonInfo | null;
};

export type ArenaResult<T> =
  | { status: "unavailable"; message: string; data: null }
  | { status: "error"; message: string; data: null }
  | { status: "empty"; message: string; data: T }
  | { status: "ready"; message?: string; data: T };

export const ARENA_BACKEND_MESSAGE =
  "A Arena visual está pronta. Rankings, amigos, duelos e recompensas serão ligados após a revisão dos contratos do backend Codex.";
