import {
  ARENA_BACKEND_MESSAGE,
  FUTURE_REWARDS_LOCKED,
  REAL_REWARD_CATALOG,
  nextLeagueId,
} from "./constants";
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
  LeagueId,
  RankingBoard,
  RankingEntry,
  RewardItem,
  SeasonInfo,
  SeasonStanding,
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

export function adaptOverview(
  dto: ArenaOverviewDto,
  extras?: {
    weeklyRank?: number | null;
    rankingPreview?: RankingEntry[];
    activeDuels?: Duel[];
    rankingMessage?: string | null;
  },
): ArenaOverview {
  const member = adaptMember(dto.member);
  const leagueId = member?.leagueId ?? null;
  const weeklyPoints = dto.weeklyMinutes + (dto.weeklyQuestionPoints ?? 0);
  return {
    member,
    competitiveScore: member ? weeklyPoints : null,
    weeklyRank: extras?.weeklyRank ?? null,
    consistencyLabel: null,
    consistencyDays: [],
    rankingPreview: extras?.rankingPreview ?? [],
    activeDuels: extras?.activeDuels ?? [],
    pendingRequests: dto.pendingRequests,
    rankingMessage: extras?.rankingMessage ?? null,
    progress: {
      leagueId,
      score: member ? weeklyPoints : null,
      nextLeagueId: nextLeagueId(leagueId),
      progressRatio: null,
    },
    season: dto.season
      ? {
          id: dto.season.id,
          title: dto.season.name,
          startsAt: null,
          endsAt: dto.season.endsAt,
          rewardsSummary: `Regra v${dto.season.ruleVersion}`,
          status: "active",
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
  return {
    scope: dto.scope,
    week: dto.week,
    entries,
    total: dto.total,
    currentUserRank: dto.myRank,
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
  expired: "expired",
  cancelled: "cancelled",
  completed: "completed",
};

const HISTORY_STATUSES = new Set<DuelStatus>(["completed", "declined", "expired", "cancelled"]);

export function adaptDuel(
  dto: ArenaDuelDto,
  currentUserId: string | null,
  handles?: ReadonlyMap<string, string>,
): Duel {
  const iAmInviter = currentUserId != null && dto.inviter === currentUserId;
  const opponentId = iAmInviter ? dto.opponent : dto.inviter;
  const myMinutes = iAmInviter ? dto.inviter_minutes : dto.opponent_minutes;
  const theirMinutes = iAmInviter ? dto.opponent_minutes : dto.inviter_minutes;

  return {
    id: dto.id,
    opponent: {
      id: opponentId,
      displayName: handles?.get(opponentId) ?? "Participante",
    },
    goalMinutes: dto.goal_minutes,
    durationHours: dto.duration_hours,
    deadlineAt: dto.ends_at,
    invitedAt: dto.invited_at,
    status: DUEL_STATUS_MAP[dto.status],
    myProgressMinutes: myMinutes,
    opponentProgressMinutes: theirMinutes,
    winnerId: dto.winner,
    awaitingMyResponse:
      currentUserId != null && dto.status === "invited" && dto.opponent === currentUserId,
    canCancel: currentUserId != null && dto.status === "invited" && dto.inviter === currentUserId,
  };
}

export function adaptDuels(
  list: ArenaDuelDto[],
  currentUserId: string | null,
  handles?: ReadonlyMap<string, string>,
): { active: Duel[]; pending: Duel[]; history: Duel[] } {
  const mapped = list.map((item) => adaptDuel(item, currentUserId, handles));
  return {
    active: mapped.filter((duel) => duel.status === "active"),
    pending: mapped.filter((duel) => duel.status === "pending"),
    history: mapped.filter((duel) => HISTORY_STATUSES.has(duel.status)),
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

const MOVEMENT_LABEL = {
  promoted: "promovido",
  retained: "permaneceu",
  relegated: "rebaixado",
} as const;

export function adaptSeasonHistory(results: ArenaSeasonResultDto[]): SeasonInfo[] {
  return results.map((item) => ({
    id: item.season_id,
    title: `Temporada · ${item.league_after}`,
    startsAt: null,
    endsAt: item.closed_at,
    rewardsSummary: `${item.points} pts · ${MOVEMENT_LABEL[item.movement]} · liga ${item.league_before} → ${item.league_after}`,
    status: "closed" as const,
  }));
}

export function adaptSeasonStandings(
  rows: Array<ArenaLeaderboardRow & { movement: SeasonStanding["movement"] }>,
  currentUserId: string | null,
): SeasonStanding[] {
  return rows.map((row) => ({
    rank: row.rank,
    handle: row.handle,
    points: row.points,
    movement: row.movement,
    isCurrentUser: currentUserId != null && row.userId === currentUserId,
  }));
}

export function isOfficialLeague(value: string): value is LeagueId {
  return (
    value === "bronze" ||
    value === "prata" ||
    value === "ouro" ||
    value === "diamante" ||
    value === "mestre"
  );
}

/** Une o catálogo V1 com o inventário do servidor. `unlocked: false` nunca vira conquista. */
export function adaptRewards(granted: ArenaRewardDto[]): {
  items: RewardItem[];
  future: RewardItem[];
} {
  const byCode = new Map(granted.map((item) => [item.code, item]));
  const items: RewardItem[] = REAL_REWARD_CATALOG.map((catalog) => {
    const hit = byCode.get(catalog.id);
    const unlocked = hit?.unlocked === true;
    return {
      ...catalog,
      kind: hit?.kind ?? catalog.kind,
      title: hit?.label || catalog.title,
      description: hit?.description || catalog.description,
      unlockRule: hit?.unlockRule || catalog.unlockRule,
      unlocked,
      grantedAt: unlocked ? (hit?.grantedAt ?? null) : null,
      source: "v1" as const,
    };
  });
  return {
    items,
    future: FUTURE_REWARDS_LOCKED.map((item) => ({ ...item, unlocked: false })),
  };
}
