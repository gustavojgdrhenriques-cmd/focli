import { FUTURE_REWARDS_LOCKED, LEAGUE_DEFINITIONS, REAL_REWARD_CATALOG } from "./constants";
import {
  ARENA_BACKEND_MESSAGE,
  type ArenaEnrollmentInput,
  type ArenaOverview,
  type ArenaResult,
  type Duel,
  type FriendRelation,
  type RankingBoard,
  type RankingScope,
  type RewardItem,
  type SeasonInfo,
} from "./types";

/**
 * Camada de serviços da Arena.
 * Após o merge/autorização do PR #27, as leituras devem chamar as server functions
 * e passar o resultado pelos adaptadores em `./adapters`.
 * Até lá: estados vazios honestos; mutações indisponíveis; sem placares fictícios.
 */

const unavailable = <T>(): ArenaResult<T> => ({
  status: "unavailable",
  message: ARENA_BACKEND_MESSAGE,
  data: null,
});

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
    progress: {
      leagueId: null,
      score: null,
      nextLeagueId: null,
      progressRatio: null,
    },
    season: null,
  };
}

function emptyBoard(scope: RankingScope): RankingBoard {
  return { scope, entries: [], currentUserRank: null };
}

function plannedRewards(): { items: RewardItem[]; future: RewardItem[] } {
  return {
    items: REAL_REWARD_CATALOG.map((item) => ({
      ...item,
      unlocked: false,
      grantedAt: null,
    })),
    future: FUTURE_REWARDS_LOCKED,
  };
}

export const arenaService = {
  async getOverview(_userId: string | null): Promise<ArenaResult<ArenaOverview>> {
    void _userId;
    return {
      status: "empty",
      message: ARENA_BACKEND_MESSAGE,
      data: emptyOverview(),
    };
  },

  async getRanking(
    _userId: string | null,
    scope: RankingScope,
  ): Promise<ArenaResult<RankingBoard>> {
    void _userId;
    return {
      status: "empty",
      message: ARENA_BACKEND_MESSAGE,
      data: emptyBoard(scope),
    };
  },

  async getLeagues(_userId: string | null): Promise<
    ArenaResult<{
      leagues: typeof LEAGUE_DEFINITIONS;
      progress: ArenaOverview["progress"];
      season: SeasonInfo | null;
      history: SeasonInfo[];
    }>
  > {
    void _userId;
    return {
      status: "empty",
      message: ARENA_BACKEND_MESSAGE,
      data: {
        leagues: LEAGUE_DEFINITIONS,
        progress: emptyOverview().progress,
        season: null,
        history: [],
      },
    };
  },

  async getFriends(_userId: string | null): Promise<
    ArenaResult<{
      friends: FriendRelation[];
      incoming: FriendRelation[];
      outgoing: FriendRelation[];
    }>
  > {
    void _userId;
    return {
      status: "empty",
      message: ARENA_BACKEND_MESSAGE,
      data: { friends: [], incoming: [], outgoing: [] },
    };
  },

  async searchUsers(
    _userId: string | null,
    _query: string,
  ): Promise<ArenaResult<{ results: FriendRelation["user"][] }>> {
    void _userId;
    void _query;
    return unavailable();
  },

  async getDuels(_userId: string | null): Promise<
    ArenaResult<{
      active: Duel[];
      pending: Duel[];
      history: Duel[];
    }>
  > {
    void _userId;
    return {
      status: "empty",
      message: ARENA_BACKEND_MESSAGE,
      data: { active: [], pending: [], history: [] },
    };
  },

  async getRewards(
    _userId: string | null,
  ): Promise<ArenaResult<{ items: RewardItem[]; future: RewardItem[] }>> {
    void _userId;
    return {
      status: "empty",
      message: ARENA_BACKEND_MESSAGE,
      data: plannedRewards(),
    };
  },

  async enroll(_input: ArenaEnrollmentInput): Promise<ArenaResult<null>> {
    void _input;
    return unavailable();
  },

  async inviteFriend(): Promise<ArenaResult<null>> {
    return unavailable();
  },
  async respondFriendRequest(): Promise<ArenaResult<null>> {
    return unavailable();
  },
  async removeFriend(): Promise<ArenaResult<null>> {
    return unavailable();
  },
  async createDuel(): Promise<ArenaResult<null>> {
    return unavailable();
  },
  async respondDuel(): Promise<ArenaResult<null>> {
    return unavailable();
  },
};

export type ArenaService = typeof arenaService;
