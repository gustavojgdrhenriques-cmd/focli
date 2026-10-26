/**
 * Espelho tipado dos contratos do backend Codex (PR #27).
 * Mantido no frontend para adaptadores — não importa o PR #27 nem migrations.
 * Fonte de verdade: src/lib/arena-contracts.ts na branch feat/arena-backend-codex.
 */

export type ArenaErrorCode = "UNAVAILABLE" | "INVALID_INPUT" | "CONFLICT" | "RATE_LIMIT";

export type BackendArenaResult<T> =
  { ok: true; value: T } | { ok: false; code: ArenaErrorCode; message: string };

export type ArenaLeague = "bronze" | "prata" | "ouro" | "diamante" | "mestre";

export type ArenaMember = {
  handle: string;
  league: ArenaLeague;
  discoverable: boolean;
  rankedVisible: boolean;
  allowDuels: boolean;
};

export type ArenaOverviewDto = {
  member: ArenaMember | null;
  weeklyMinutes: number;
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

export type ArenaLeaderboardDto = {
  week: string;
  scope: "global" | "friends" | "league";
  limit: number;
  offset: number;
  rows: ArenaLeaderboardRow[];
};

export type ArenaSeasonDto = {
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

export type ArenaSeasonResultDto = {
  season_id: string;
  user_id: string;
  league_before: ArenaLeague;
  league_after: ArenaLeague;
  points: number;
  minutes: number;
  league_rank: number;
  movement: "promoted" | "retained" | "relegated";
  closed_at: string;
};

export type ArenaFriendDto = {
  userId: string;
  handle: string;
  status: "pending" | "accepted";
  direction: "incoming" | "outgoing";
};

/** Resposta de duelo: mistura camelCase e snake_case do RPC. */
export type ArenaDuelDto = {
  id: string;
  inviter: string;
  opponent: string;
  goal_minutes: number;
  duration_hours: number;
  status: "invited" | "active" | "declined" | "cancelled" | "completed";
  invited_at: string;
  accepted_at: string | null;
  ends_at: string | null;
  finalized_at: string | null;
  inviter_minutes: number | null;
  opponent_minutes: number | null;
  winner: string | null;
};

export type ArenaRewardDto = {
  code: string;
  kind: "medal" | "title" | "cosmetic";
  label: string;
  grantedAt: string;
};
