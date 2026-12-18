/** Backend contract for the Arena frontend. All list reads require authentication. */
export type ArenaErrorCode = "UNAVAILABLE" | "INVALID_INPUT" | "CONFLICT" | "RATE_LIMIT";
export type ArenaResult<T> =
  { ok: true; value: T } | { ok: false; code: ArenaErrorCode; message: string };
export type ArenaLeague = "bronze" | "prata" | "ouro" | "diamante" | "mestre";
export type ArenaMember = {
  handle: string;
  league: ArenaLeague;
  discoverable: boolean;
  rankedVisible: boolean;
  allowDuels: boolean;
};
export type ArenaOverview = {
  member: ArenaMember | null;
  weeklyMinutes: number;
  weeklyQuestionPoints?: number | undefined;
  pendingRequests: number;
  season: { id: string; name: string; endsAt: string; ruleVersion: number } | null;
};
export type ArenaLeaderboardRow = {
  userId: string;
  handle: string;
  league: ArenaLeague;
  minutes: number;
  points: number;
  rank: number;
};
export type ArenaLeaderboard = {
  week: string;
  scope: "global" | "friends" | "league";
  limit: number;
  offset: number;
  total: number;
  myRank: number | null;
  rows: ArenaLeaderboardRow[];
};
export type ArenaSeasonLeaderboard = {
  seasonId: string;
  league: ArenaLeague;
  limit: number;
  offset: number;
  rows: (ArenaLeaderboardRow & {
    movement: "promoted" | "retained" | "relegated";
    leagueSize?: number | undefined;
    promotionSlots?: number | undefined;
    relegationSlots?: number | undefined;
    reachedAt?: string | null | undefined;
  })[];
};
/** Live 14-day standings. Weekly rankings remain a separate endpoint. */
export type ArenaSeasonStandings = {
  seasonId: string;
  league: ArenaLeague;
  startsAt: string;
  endsAt: string;
  limit: number;
  offset: number;
  pointsPerMinute: number;
  minimumPromotionPoints: number;
  leagueSize: number;
  promotionSlots: number;
  relegationSlots: number;
  bandMinParticipants: number | null;
  bandMaxParticipants: number | null;
  visibleTotal: number;
  myRank: number | null;
  myPoints: number | null;
  /** Eligibility threshold only; a slot and final placement are still required. */
  pointsToEligibility: number | null;
  rows: (ArenaLeaderboardRow & { reachedAt: string | null })[];
};
export type ArenaSeason = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  status: "active" | "closed";
  ruleVersion: number;
  pointsPerMinute: number;
  promoteTopCount: number;
  relegateBottomCount: number;
  minimumPromotionPoints: number;
  description: string;
};
export type ArenaSeasonResult = {
  season_id: string;
  user_id: string;
  league_before: ArenaLeague;
  league_after: ArenaLeague;
  points: number;
  minutes: number;
  league_rank: number;
  movement: "promoted" | "retained" | "relegated";
  league_size?: number | undefined;
  promotion_slots?: number | undefined;
  relegation_slots?: number | undefined;
  tie_reached_at?: string | null | undefined;
  closed_at: string;
};
export type ArenaFriend = {
  userId: string;
  handle: string;
  status: "pending" | "accepted";
  direction: "incoming" | "outgoing";
};
export type ArenaDuel = {
  id: string;
  inviter: string;
  opponent: string;
  goal_minutes: number;
  duration_hours: number;
  status: "invited" | "active" | "declined" | "expired" | "cancelled" | "completed";
  invited_at: string;
  accepted_at: string | null;
  ends_at: string | null;
  finalized_at: string | null;
  inviter_minutes: number | null;
  opponent_minutes: number | null;
  winner: string | null;
};
export type ArenaReward = {
  code: string;
  kind: "medal" | "title" | "cosmetic";
  label: string;
  description: string;
  unlockRule: string;
  unlocked: boolean;
  grantedAt: string | null;
};
