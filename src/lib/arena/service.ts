import {
  acceptArenaDuel,
  blockArenaUser,
  cancelArenaDuel,
  createArenaDuel,
  declineArenaDuel,
  finishArenaDuel,
  getArenaDuels,
  getArenaBlockedUsers,
  getArenaFriends,
  getArenaLeaderboard,
  getArenaLeagues,
  getArenaOverview,
  getArenaRewards,
  getArenaSeason,
  getArenaSeasonLeaderboard,
  getArenaSeasonStandings,
  removeArenaFriend,
  respondFriendRequest,
  searchArenaUsers,
  sendFriendRequest,
  setArenaMember,
  unblockArenaUser,
} from "@/lib/arena.functions";
import {
  adaptDuels,
  adaptFriends,
  adaptLeaderboard,
  adaptMember,
  adaptOverview,
  adaptRewards,
  adaptSeason,
  adaptSeasonHistory,
  adaptSeasonStandings,
  fromBackendResult,
  isOfficialLeague,
} from "./adapters";
import { HANDLE_PATTERN, LEAGUE_DEFINITIONS, nextLeagueId } from "./constants";
import type {
  ArenaFriendDto,
  ArenaLeague,
  ArenaSeasonStandings,
  BackendArenaResult,
} from "./contracts";
import type {
  ArenaEnrollmentInput,
  ArenaLeaguesData,
  ArenaMemberProfile,
  ArenaOverview,
  ArenaResult,
  ArenaUserSummary,
  Duel,
  FriendRelation,
  LeagueId,
  RankingBoard,
  RankingScope,
  RewardItem,
} from "./types";
import { ARENA_BACKEND_MESSAGE, ARENA_NO_SEASON_MESSAGE, ARENA_SIGN_IN_MESSAGE } from "./types";

const ACTION_FAILED = "Não foi possível concluir a ação da Arena.";

async function call<T>(run: () => Promise<BackendArenaResult<T>>): Promise<BackendArenaResult<T>> {
  try {
    const result = await run();
    if (!result || typeof result !== "object" || !("ok" in result)) {
      return { ok: false, code: "UNAVAILABLE", message: "A resposta da Arena está indisponível." };
    }
    return result;
  } catch {
    return { ok: false, code: "UNAVAILABLE", message: ACTION_FAILED };
  }
}

function signIn<T>(data: T): ArenaResult<T> {
  return { status: "empty", message: ARENA_SIGN_IN_MESSAGE, data };
}

function present<T>(empty: boolean, message: string, data: T): ArenaResult<T> {
  return empty ? { status: "empty", message, data } : { status: "ready", data };
}

function emptyOverview(): ArenaOverview {
  return {
    member: null,
    competitiveScore: null,
    weeklyRank: null,
    consistencyLabel: null,
    consistencyDays: [],
    rankingPreview: [],
    activeDuels: [],
    pendingRequests: 0,
    rankingMessage: null,
    progress: { leagueId: null, score: null, nextLeagueId: null, progressRatio: null },
    season: null,
  };
}

function emptyBoard(scope: RankingScope): RankingBoard {
  return { scope, entries: [], currentUserRank: null, total: 0 };
}

function emptyLeagues(): ArenaLeaguesData {
  return {
    leagues: LEAGUE_DEFINITIONS,
    progress: emptyOverview().progress,
    season: null,
    history: [],
    seasonNotice: ARENA_NO_SEASON_MESSAGE,
    standings: [],
  };
}

function lockedRewards(): { items: RewardItem[]; future: RewardItem[] } {
  return adaptRewards([]);
}

function friendHandles(list: ArenaFriendDto[]): Map<string, string> {
  return new Map(list.map((item) => [item.userId, item.handle]));
}

function confirmed(message: string): ArenaResult<null> {
  return { status: "ready", message, data: null };
}

export const arenaService = {
  async getOverview(userId: string | null): Promise<ArenaResult<ArenaOverview>> {
    if (!userId) return signIn(emptyOverview());
    const overviewResult = await call(() => getArenaOverview());
    if (!overviewResult.ok) return fromBackendResult(overviewResult, () => emptyOverview());

    const [boardResult, duelsResult, friendsResult] = await Promise.all([
      call(() =>
        getArenaLeaderboard({
          data: { scope: "global", week: null, league: null, limit: 5, offset: 0 },
        }),
      ),
      call(() => getArenaDuels()),
      call(() => getArenaFriends()),
    ]);
    const handles = friendsResult.ok
      ? friendHandles(friendsResult.value)
      : new Map<string, string>();
    const board = boardResult.ok ? adaptLeaderboard(boardResult.value, userId) : null;
    const duels = duelsResult.ok ? adaptDuels(duelsResult.value, userId, handles) : null;
    const overview = adaptOverview(overviewResult.value, {
      weeklyRank: board?.currentUserRank ?? null,
      rankingPreview: board?.entries ?? [],
      activeDuels: duels?.active.slice(0, 3) ?? [],
      rankingMessage: boardResult.ok ? null : boardResult.message,
    });
    const noActivity = overview.member == null && overview.rankingPreview.length === 0;
    if (noActivity) {
      return {
        status: "empty",
        message: overview.season ? ARENA_BACKEND_MESSAGE : ARENA_NO_SEASON_MESSAGE,
        data: overview,
      };
    }
    return overview.season
      ? { status: "ready", data: overview }
      : { status: "ready", message: ARENA_NO_SEASON_MESSAGE, data: overview };
  },

  async getRanking(userId: string | null, scope: RankingScope): Promise<ArenaResult<RankingBoard>> {
    if (!userId) return signIn(emptyBoard(scope));
    let league: ArenaLeague | null = null;
    if (scope === "league") {
      const overview = await call(() => getArenaOverview());
      if (!overview.ok) return fromBackendResult(overview, () => emptyBoard(scope));
      if (!overview.value.member) {
        return {
          status: "empty",
          message: "Entre na Arena para ver o ranking da sua liga.",
          data: emptyBoard(scope),
        };
      }
      league = overview.value.member.league;
    }
    const result = await call(() =>
      getArenaLeaderboard({
        data: { scope, week: null, league, limit: 20, offset: 0 },
      }),
    );
    if (!result.ok) {
      if (scope === "league" && result.code === "INVALID_INPUT") {
        return { status: "empty", message: ARENA_NO_SEASON_MESSAGE, data: emptyBoard(scope) };
      }
      return fromBackendResult(result, () => emptyBoard(scope));
    }
    const board = adaptLeaderboard(result.value, userId);
    const empty = board.entries.length === 0 && board.currentUserRank == null;
    return present(empty, "Ainda não há classificação nesta semana.", board);
  },

  async getSeasonStandings(
    userId: string | null,
    input: {
      seasonId?: string | null;
      league?: ArenaLeague | null;
      limit?: number;
      offset?: number;
    } = {},
  ): Promise<ArenaResult<ArenaSeasonStandings | null>> {
    if (!userId) return signIn(null);
    const result = await call(() =>
      getArenaSeasonStandings({
        data: {
          seasonId: input.seasonId ?? null,
          league: input.league ?? null,
          limit: input.limit ?? 20,
          offset: input.offset ?? 0,
        },
      }),
    );
    if (!result.ok && result.code === "INVALID_INPUT") {
      return { status: "empty", message: ARENA_NO_SEASON_MESSAGE, data: null };
    }
    return fromBackendResult(result, (standings) => standings);
  },

  async getLeagues(userId: string | null): Promise<ArenaResult<ArenaLeaguesData>> {
    if (!userId) return signIn(emptyLeagues());
    const [leaguesResult, seasonResult, overviewResult] = await Promise.all([
      call(() => getArenaLeagues()),
      call(() => getArenaSeason({ data: { seasonId: null } })),
      call(() => getArenaOverview()),
    ]);
    if (!leaguesResult.ok) return fromBackendResult(leaguesResult, () => emptyLeagues());
    if (!leaguesResult.value.every(isOfficialLeague) || !leaguesResult.value.includes("diamante")) {
      return {
        status: "error",
        message: "A lista de ligas recebida não confere com o contrato.",
        data: null,
      };
    }
    const allowed = new Set<LeagueId>(leaguesResult.value);
    const leagues = LEAGUE_DEFINITIONS.filter((item) => allowed.has(item.id));
    const member = overviewResult.ok ? adaptMember(overviewResult.value.member) : null;
    const season = seasonResult.ok ? adaptSeason(seasonResult.value.season) : null;
    const myResult = seasonResult.ok ? seasonResult.value.myResult : null;
    const history = myResult ? adaptSeasonHistory([myResult]) : [];
    let standings: ArenaLeaguesData["standings"] = [];
    if (season?.status === "closed" && myResult && isOfficialLeague(myResult.league_before)) {
      const board = await call(() =>
        getArenaSeasonLeaderboard({
          data: {
            seasonId: season.id,
            league: myResult.league_before,
            limit: 20,
            offset: 0,
          },
        }),
      );
      if (board.ok) standings = adaptSeasonStandings(board.value.rows, userId);
    }
    const data: ArenaLeaguesData = {
      leagues,
      progress: {
        leagueId: member?.leagueId ?? null,
        score:
          member && overviewResult.ok
            ? overviewResult.value.weeklyMinutes + (overviewResult.value.weeklyQuestionPoints ?? 0)
            : null,
        nextLeagueId: nextLeagueId(member?.leagueId ?? null),
        progressRatio: null,
      },
      season,
      history,
      seasonNotice: season?.status === "active" ? null : ARENA_NO_SEASON_MESSAGE,
      standings,
    };
    const hasContext = Boolean(season || member);
    return hasContext
      ? data.seasonNotice
        ? { status: "ready", message: data.seasonNotice, data }
        : { status: "ready", data }
      : { status: "empty", message: data.seasonNotice ?? ARENA_NO_SEASON_MESSAGE, data };
  },

  async getFriends(userId: string | null): Promise<
    ArenaResult<{
      friends: FriendRelation[];
      incoming: FriendRelation[];
      outgoing: FriendRelation[];
    }>
  > {
    if (!userId) return signIn({ friends: [], incoming: [], outgoing: [] });
    const result = await call(() => getArenaFriends());
    return fromBackendResult(
      result,
      adaptFriends,
      (value) => value.friends.length + value.incoming.length + value.outgoing.length === 0,
    );
  },

  async getBlockedUsers(userId: string | null): Promise<ArenaResult<ArenaUserSummary[]>> {
    if (!userId) return signIn([]);
    const result = await call(() => getArenaBlockedUsers());
    return fromBackendResult(
      result,
      (rows) => rows.map((row) => ({ id: row.userId, displayName: row.handle ?? "Participante" })),
      (rows) => rows.length === 0,
    );
  },

  async searchUsers(
    userId: string | null,
    query: string,
  ): Promise<ArenaResult<{ results: FriendRelation["user"][] }>> {
    if (!userId) return signIn({ results: [] });
    const prefix = query.trim().toLowerCase();
    if (!HANDLE_PATTERN.test(prefix)) {
      return {
        status: "error",
        message: "A busca usa de 3 a 20 caracteres: a-z, 0-9 e _.",
        data: null,
      };
    }
    const result = await call(() => searchArenaUsers({ data: { prefix } }));
    return fromBackendResult(
      result,
      (rows) => ({
        results: rows.map((row) => ({ id: row.userId, displayName: row.handle })),
      }),
      (value) => value.results.length === 0,
    );
  },

  async getDuels(userId: string | null): Promise<
    ArenaResult<{
      active: Duel[];
      pending: Duel[];
      history: Duel[];
    }>
  > {
    if (!userId) return signIn({ active: [], pending: [], history: [] });
    const [duelsResult, friendsResult] = await Promise.all([
      call(() => getArenaDuels()),
      call(() => getArenaFriends()),
    ]);
    if (!duelsResult.ok)
      return fromBackendResult(duelsResult, () => ({ active: [], pending: [], history: [] }));
    const handles = friendsResult.ok ? friendHandles(friendsResult.value) : undefined;
    const lists = adaptDuels(duelsResult.value, userId, handles);
    const empty = lists.active.length + lists.pending.length + lists.history.length === 0;
    return present(empty, "Você ainda não tem duelos.", lists);
  },

  async getRewards(
    userId: string | null,
  ): Promise<ArenaResult<{ items: RewardItem[]; future: RewardItem[] }>> {
    if (!userId) return signIn(lockedRewards());
    const result = await call(() => getArenaRewards());
    if (!result.ok) return fromBackendResult(result, () => lockedRewards());
    const rewards = adaptRewards(result.value);
    const unlocked = rewards.items.some((item) => item.unlocked);
    return present(!unlocked, "Nenhuma recompensa concedida ainda.", rewards);
  },

  async enroll(input: ArenaEnrollmentInput): Promise<ArenaResult<ArenaMemberProfile | null>> {
    if (!HANDLE_PATTERN.test(input.handle)) {
      return {
        status: "error",
        message: "O handle precisa ter de 3 a 20 caracteres: a-z, 0-9 e _.",
        data: null,
      };
    }
    const result = await call(() =>
      setArenaMember({
        data: {
          handle: input.handle,
          discoverable: input.discoverable,
          rankedVisible: input.rankedVisible,
          allowDuels: input.allowDuels,
        },
      }),
    );
    if (!result.ok) return fromBackendResult(result, () => null);
    return { status: "ready", message: "Adesão salva.", data: adaptMember(result.value) };
  },

  async inviteFriend(targetUserId: string): Promise<ArenaResult<null>> {
    const result = await call(() => sendFriendRequest({ data: { userId: targetUserId } }));
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed("Convite enviado.");
  },

  async respondFriendRequest(
    targetUserId: string,
    decision: "accept" | "decline",
  ): Promise<ArenaResult<null>> {
    const result = await call(() =>
      respondFriendRequest({ data: { userId: targetUserId, decision } }),
    );
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed(decision === "accept" ? "Solicitação aceita." : "Solicitação recusada.");
  },

  async removeFriend(targetUserId: string): Promise<ArenaResult<null>> {
    const result = await call(() => removeArenaFriend({ data: { userId: targetUserId } }));
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed("Amizade removida.");
  },

  async blockUser(targetUserId: string): Promise<ArenaResult<null>> {
    const result = await call(() => blockArenaUser({ data: { userId: targetUserId } }));
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed("Participante bloqueado. Amizade e duelos abertos foram encerrados.");
  },

  async unblockUser(targetUserId: string): Promise<ArenaResult<null>> {
    const result = await call(() => unblockArenaUser({ data: { userId: targetUserId } }));
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed("Participante desbloqueado.");
  },

  async createDuel(input: {
    opponentId: string;
    goalMinutes: number;
    durationHours: number;
  }): Promise<ArenaResult<null>> {
    if (!Number.isInteger(input.goalMinutes) || input.goalMinutes < 5 || input.goalMinutes > 240) {
      return {
        status: "error",
        message: "A meta do duelo fica entre 5 e 240 minutos.",
        data: null,
      };
    }
    if (
      !Number.isInteger(input.durationHours) ||
      input.durationHours < 1 ||
      input.durationHours > 168
    ) {
      return {
        status: "error",
        message: "A duração do duelo fica entre 1 e 168 horas.",
        data: null,
      };
    }
    const result = await call(() =>
      createArenaDuel({
        data: {
          opponentId: input.opponentId,
          goalMinutes: input.goalMinutes,
          durationHours: input.durationHours,
        },
      }),
    );
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed("Convite de duelo enviado.");
  },

  async respondDuel(duelId: string, decision: "accept" | "decline"): Promise<ArenaResult<null>> {
    const run =
      decision === "accept"
        ? () => acceptArenaDuel({ data: { duelId } })
        : () => declineArenaDuel({ data: { duelId } });
    const result = await call(run);
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed(decision === "accept" ? "Duelo aceito." : "Duelo recusado.");
  },

  async cancelDuel(duelId: string): Promise<ArenaResult<null>> {
    const result = await call(() => cancelArenaDuel({ data: { duelId } }));
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed("Convite cancelado.");
  },

  async finishDuel(duelId: string): Promise<ArenaResult<null>> {
    const result = await call(() => finishArenaDuel({ data: { duelId } }));
    if (!result.ok) return fromBackendResult(result, () => null);
    return confirmed("Resultado do duelo apurado.");
  },
};

export type ArenaService = typeof arenaService;
