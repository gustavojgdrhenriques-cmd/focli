import { LEAGUE_DEFINITIONS, REWARD_CATALOG_PLACEHOLDER } from "./constants";
import {
  ARENA_BACKEND_MESSAGE,
  type ArenaOverview,
  type ArenaResult,
  type Duel,
  type FriendRelation,
  type RankingBoard,
  type RewardItem,
  type SeasonInfo,
} from "./types";

/**
 * Camada de serviços da Arena.
 * Enquanto os endpoints Codex não estiverem revisados e disponíveis,
 * todas as leituras retornam estado vazio/indisponível — sem pontuação fictícia.
 * Mutações sociais retornam erro explícito e não tocam o banco.
 */

const unavailable = <T>(): ArenaResult<T> => ({
  status: "unavailable",
  message: ARENA_BACKEND_MESSAGE,
  data: null,
});

function emptyOverview(): ArenaOverview {
  return {
    competitiveScore: null,
    weeklyRank: null,
    consistencyLabel: null,
    consistencyDays: [],
    rankingPreview: [],
    activeDuels: [],
    progress: {
      leagueId: null,
      score: null,
      nextLeagueId: null,
      progressRatio: null,
    },
    season: null,
  };
}

function emptyBoard(scope: RankingBoard["scope"]): RankingBoard {
  return { scope, entries: [], currentUserRank: null };
}

function plannedRewards(): RewardItem[] {
  return REWARD_CATALOG_PLACEHOLDER.map((item) => ({
    ...item,
    unlocked: false,
  }));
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
    scope: RankingBoard["scope"],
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

  async getRewards(_userId: string | null): Promise<ArenaResult<{ items: RewardItem[] }>> {
    void _userId;
    return {
      status: "empty",
      message: ARENA_BACKEND_MESSAGE,
      data: { items: plannedRewards() },
    };
  },

  /** Mutações bloqueadas até contratos Codex. */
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
