import { ARENA_BACKEND_MESSAGE, FUTURE_REWARDS_LOCKED, REAL_REWARD_CATALOG } from "./constants";
import type {
  ArenaDuelDto,
  ArenaFriendDto,
  ArenaLeaderboardDto,
  ArenaLeaderboardRow,
  ArenaMember,
  ArenaOverviewDto,
  ArenaRewardDto,
  ArenaSeasonDto,
  ArenaSeasonResultDto,
  BackendArenaResult,
} from "./contracts";
import type {
  ArenaMemberProfile,
  ArenaOverview,
  ArenaResult,
  Duel,
  DuelStatus,
  FriendRelation,
  RankingBoard,
  RankingEntry,
  RewardItem,
  SeasonInfo,
} from "./types";

export function fromBackendResult<T, U>(
  result: BackendArenaResult<T>,
  map: (value: T) => U,
  emptyWhen?: (value: U) => boolean,
): ArenaResult<U> {
  if (!result.ok) {
    return {
      status: result.code === "UNAVAILABLE" ? "unavailable" : "error",
      message: result.message || ARENA_BACKEND_MESSAGE,
      data: null,
    };
  }
  const data = map(result.value);
  if (emptyWhen?.(data)) {
    return { status: "empty", message: ARENA_BACKEND_MESSAGE, data };
  }
  return { status: "ready", data };
}

export function adaptMember(member: ArenaMember | null): ArenaMemberProfile | null {
  if (!member) return null;
  return {
    handle: member.handle,
    leagueId: member.league,
    discoverable: member.discoverable,
    rankedVisible: member.rankedVisible,
    allowDuels: member.allowDuels,
  };
}

export function adaptOverview(dto: ArenaOverviewDto): ArenaOverview {
  const member = adaptMember(dto.member);
  return {
    member,
    competitiveScore: dto.member ? dto.weeklyMinutes : null,
    weeklyRank: null,
    consistencyLabel: null,
    consistencyDays: [],
    rankingPreview: [],
    activeDuels: [],
    pendingRequests: dto.pendingRequests,
    progress: {
      leagueId: member?.leagueId ?? null,
      score: dto.member ? dto.weeklyMinutes : null,
      nextLeagueId: null,
      progressRatio: null,
    },
    season: dto.season
      ? {
          id: dto.season.id,
          title: dto.season.name,
          startsAt: null,
          endsAt: dto.season.endsAt,
          rewardsSummary: `Regra v${dto.season.ruleVersion}`,
        }
      : null,
  };
}

export function adaptLeaderboardRow(
  row: ArenaLeaderboardRow,
  currentUserId?: string | null,
): RankingEntry {
  return {
    rank: row.rank,
    score: row.points,
    minutes: row.minutes,
    isCurrentUser: currentUserId ? row.userId === currentUserId : false,
    user: {
      id: row.userId,
      displayName: row.handle,
      leagueId: row.league,
    },
  };
}

export function adaptLeaderboard(
  dto: ArenaLeaderboardDto,
  currentUserId?: string | null,
): RankingBoard {
  const entries = dto.rows.map((row) => adaptLeaderboardRow(row, currentUserId));
  const mine = entries.find((entry) => entry.isCurrentUser);
  return {
    scope: dto.scope,
    week: dto.week,
    entries,
    currentUserRank: mine?.rank ?? null,
  };
}

export function adaptFriend(dto: ArenaFriendDto): FriendRelation {
  const status =
    dto.status === "accepted" ? "accepted" : dto.direction === "incoming" ? "incoming" : "outgoing";
  return {
    id: `${dto.userId}:${dto.direction}:${dto.status}`,
    user: { id: dto.userId, displayName: dto.handle },
    status,
  };
}

export function adaptFriends(list: ArenaFriendDto[]): {
  friends: FriendRelation[];
  incoming: FriendRelation[];
  outgoing: FriendRelation[];
} {
  const mapped = list.map(adaptFriend);
  return {
    friends: mapped.filter((item) => item.status === "accepted"),
    incoming: mapped.filter((item) => item.status === "incoming"),
    outgoing: mapped.filter((item) => item.status === "outgoing"),
  };
}

const DUEL_STATUS_MAP: Record<ArenaDuelDto["status"], DuelStatus> = {
  invited: "pending",
  active: "active",
  declined: "declined",
  cancelled: "cancelled",
  completed: "completed",
};

export function adaptDuel(dto: ArenaDuelDto, currentUserId: string | null): Duel {
  const iAmInviter = currentUserId != null && dto.inviter === currentUserId;
  const opponentId = iAmInviter ? dto.opponent : dto.inviter;
  const myMinutes = iAmInviter ? dto.inviter_minutes : dto.opponent_minutes;
  const theirMinutes = iAmInviter ? dto.opponent_minutes : dto.inviter_minutes;

  return {
    id: dto.id,
    opponent: { id: opponentId, displayName: opponentId.slice(0, 8) },
    goalMinutes: dto.goal_minutes,
    durationHours: dto.duration_hours,
    deadlineAt: dto.ends_at,
    invitedAt: dto.invited_at,
    status: DUEL_STATUS_MAP[dto.status],
    myProgressMinutes: myMinutes,
    opponentProgressMinutes: theirMinutes,
    winnerId: dto.winner,
  };
}

export function adaptDuels(
  list: ArenaDuelDto[],
  currentUserId: string | null,
): { active: Duel[]; pending: Duel[]; history: Duel[] } {
  const mapped = list.map((item) => adaptDuel(item, currentUserId));
  return {
    active: mapped.filter((d) => d.status === "active"),
    pending: mapped.filter((d) => d.status === "pending"),
    history: mapped.filter(
      (d) => d.status === "completed" || d.status === "declined" || d.status === "cancelled",
    ),
  };
}

export function adaptSeason(dto: ArenaSeasonDto | null): SeasonInfo | null {
  if (!dto) return null;
  return {
    id: dto.id,
    title: dto.name,
    startsAt: dto.startsAt,
    endsAt: dto.endsAt,
    rewardsSummary: dto.description || `${dto.pointsPerMinute} pt/min · regra v${dto.ruleVersion}`,
    status: dto.status,
  };
}

export function adaptSeasonHistory(results: ArenaSeasonResultDto[]): SeasonInfo[] {
  return results.map((item) => ({
    id: item.season_id,
    title: `Temporada · ${item.league_after}`,
    startsAt: null,
    endsAt: item.closed_at,
    rewardsSummary: `${item.points} pts · ${item.movement} · liga ${item.league_before} → ${item.league_after}`,
    status: "closed" as const,
  }));
}

/** Une inventário real do backend com catálogo V1 e propostas futuras. */
export function adaptRewards(granted: ArenaRewardDto[]): {
  items: RewardItem[];
  future: RewardItem[];
} {
  const byCode = new Map(granted.map((item) => [item.code, item]));
  const items: RewardItem[] = REAL_REWARD_CATALOG.map((catalog) => {
    const hit = byCode.get(catalog.id);
    return {
      ...catalog,
      unlocked: Boolean(hit),
      grantedAt: hit?.grantedAt ?? null,
      source: "v1" as const,
    };
  });
  return { items, future: FUTURE_REWARDS_LOCKED };
}
