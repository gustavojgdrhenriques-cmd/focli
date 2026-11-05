/**
 * Espelho dos contratos em `src/lib/arena-contracts.ts`.
 * Os nomes daqui são os do RPC; a UI usa os modelos em `./types`.
 */
export type {
  ArenaDuel as ArenaDuelDto,
  ArenaErrorCode,
  ArenaFriend as ArenaFriendDto,
  ArenaLeaderboard as ArenaLeaderboardDto,
  ArenaLeaderboardRow,
  ArenaLeague,
  ArenaMember,
  ArenaOverview as ArenaOverviewDto,
  ArenaReward as ArenaRewardDto,
  ArenaSeason as ArenaSeasonDto,
  ArenaSeasonLeaderboard,
  ArenaSeasonStandings,
  ArenaSeasonResult as ArenaSeasonResultDto,
  ArenaResult as BackendArenaResult,
} from "@/lib/arena-contracts";
