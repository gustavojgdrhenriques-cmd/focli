import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type {
  ArenaDuel,
  ArenaFriend,
  ArenaLeaderboard,
  ArenaLeague,
  ArenaMember,
  ArenaOverview,
  ArenaResult,
  ArenaReward,
  ArenaSeason,
  ArenaSeasonLeaderboard,
  ArenaSeasonStandings,
  ArenaSeasonResult,
} from "./arena-contracts";

type RpcClient = {
  rpc: (
    name: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{
    data: unknown;
    error: { code?: string } | null;
  }>;
};

async function arenaRpc<T>(
  client: unknown,
  name: string,
  schema: z.ZodType<T>,
  args?: Record<string, unknown>,
): Promise<ArenaResult<T>> {
  const { data, error } = await (client as RpcClient).rpc(name, args);
  if (error) {
    const code =
      error.code === "22023"
        ? "INVALID_INPUT"
        : error.code === "23505"
          ? "CONFLICT"
          : error.code === "42901"
            ? "RATE_LIMIT"
            : "UNAVAILABLE";
    return { ok: false, code, message: "A operação da Arena não pôde ser concluída." };
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, code: "UNAVAILABLE", message: "A resposta da Arena está indisponível." };
  }
  return { ok: true, value: parsed.data };
}

const uuid = z.string().uuid();
const handle = z.string().regex(/^[a-z0-9_]{3,20}$/);
const league = z.enum(["bronze", "prata", "ouro", "diamante", "mestre"]);
const memberSchema: z.ZodType<ArenaMember> = z.object({
  handle,
  league,
  discoverable: z.boolean(),
  rankedVisible: z.boolean(),
  allowDuels: z.boolean(),
});
const overviewSchema: z.ZodType<ArenaOverview> = z.object({
  member: memberSchema.nullable(),
  weeklyMinutes: z.number().int().nonnegative(),
  weeklyQuestionPoints: z.number().int().nonnegative().optional(),
  pendingRequests: z.number().int().nonnegative(),
  season: z
    .object({ id: uuid, name: z.string(), endsAt: z.string(), ruleVersion: z.number().int() })
    .nullable(),
});
const leaderboardRowSchema = z.object({
  userId: uuid,
  handle,
  league,
  minutes: z.number().int().nonnegative(),
  points: z.number().int().nonnegative(),
  rank: z.number().int().positive(),
});
const leaderboardSchema: z.ZodType<ArenaLeaderboard> = z.object({
  week: z.string(),
  scope: z.enum(["global", "friends", "league"]),
  limit: z.number().int().min(1).max(50),
  offset: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  myRank: z.number().int().positive().nullable(),
  rows: z.array(leaderboardRowSchema),
});
const seasonLeaderboardSchema: z.ZodType<ArenaSeasonLeaderboard> = z.object({
  seasonId: uuid,
  league,
  limit: z.number().int().min(1).max(50),
  offset: z.number().int().nonnegative(),
  rows: z.array(
    leaderboardRowSchema.extend({
      movement: z.enum(["promoted", "retained", "relegated"]),
      leagueSize: z.number().int().positive().optional(),
      promotionSlots: z.number().int().nonnegative().optional(),
      relegationSlots: z.number().int().nonnegative().optional(),
      reachedAt: z.string().nullable().optional(),
    }),
  ),
});
const seasonStandingsSchema: z.ZodType<ArenaSeasonStandings> = z.object({
  seasonId: uuid,
  league,
  startsAt: z.string(),
  endsAt: z.string(),
  limit: z.number().int().min(1).max(50),
  offset: z.number().int().min(0).max(1000),
  pointsPerMinute: z.number().int().positive(),
  minimumPromotionPoints: z.number().int().nonnegative(),
  leagueSize: z.number().int().nonnegative(),
  promotionSlots: z.number().int().nonnegative(),
  relegationSlots: z.number().int().nonnegative(),
  bandMinParticipants: z.number().int().positive().nullable(),
  bandMaxParticipants: z.number().int().positive().nullable(),
  visibleTotal: z.number().int().nonnegative(),
  myRank: z.number().int().positive().nullable(),
  myPoints: z.number().int().nonnegative().nullable(),
  pointsToEligibility: z.number().int().nonnegative().nullable(),
  rows: z.array(leaderboardRowSchema.extend({ reachedAt: z.string().nullable() })),
});
const seasonSchema: z.ZodType<ArenaSeason> = z.object({
  id: uuid,
  name: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  status: z.enum(["active", "closed"]),
  ruleVersion: z.number().int(),
  pointsPerMinute: z.number().int(),
  promoteTopCount: z.number().int(),
  relegateBottomCount: z.number().int(),
  minimumPromotionPoints: z.number().int(),
  description: z.string(),
});
const seasonResultSchema: z.ZodType<ArenaSeasonResult> = z.object({
  season_id: uuid,
  user_id: uuid,
  league_before: league,
  league_after: league,
  points: z.number().int(),
  minutes: z.number().int(),
  league_rank: z.number().int(),
  movement: z.enum(["promoted", "retained", "relegated"]),
  league_size: z.number().int().positive().optional(),
  promotion_slots: z.number().int().nonnegative().optional(),
  relegation_slots: z.number().int().nonnegative().optional(),
  tie_reached_at: z.string().nullable().optional(),
  closed_at: z.string(),
});
const friendSchema: z.ZodType<ArenaFriend> = z.object({
  userId: uuid,
  handle,
  status: z.enum(["pending", "accepted"]),
  direction: z.enum(["incoming", "outgoing"]),
});
const duelSchema: z.ZodType<ArenaDuel> = z.object({
  id: uuid,
  inviter: uuid,
  opponent: uuid,
  goal_minutes: z.number().int().min(5).max(240),
  duration_hours: z.number().int().min(1).max(168),
  status: z.enum(["invited", "active", "declined", "expired", "cancelled", "completed"]),
  invited_at: z.string(),
  accepted_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  finalized_at: z.string().nullable(),
  inviter_minutes: z.number().int().nullable(),
  opponent_minutes: z.number().int().nullable(),
  winner: uuid.nullable(),
});
const rewardSchema: z.ZodType<ArenaReward> = z.object({
  code: z.string(),
  kind: z.enum(["medal", "title", "cosmetic"]),
  label: z.string(),
  description: z.string(),
  unlockRule: z.string(),
  unlocked: z.boolean(),
  grantedAt: z.string().nullable(),
});
const statusSchema = z.object({ status: z.string() });
const memberInput = z.object({
  handle,
  discoverable: z.boolean(),
  rankedVisible: z.boolean(),
  allowDuels: z.boolean(),
});
const targetInput = z.object({ userId: uuid });
const leaderboardInput = z.object({
  scope: z.enum(["global", "friends", "league"]).default("global"),
  week: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  league: league.nullable().default(null),
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).max(1000).default(0),
});

export const getArenaOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaOverview>> =>
    arenaRpc(context.supabase, "arena_overview", overviewSchema),
  );

export const setArenaMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => memberInput.parse(input))
  .handler(async ({ context, data }) =>
    arenaRpc(context.supabase, "arena_member", memberSchema, {
      p_handle: data.handle,
      p_discoverable: data.discoverable,
      p_ranked_visible: data.rankedVisible,
      p_allow_duels: data.allowDuels,
    }),
  );

export const getArenaLeaderboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => leaderboardInput.parse(input))
  .handler(async ({ context, data }): Promise<ArenaResult<ArenaLeaderboard>> =>
    arenaRpc(context.supabase, "arena_rankings", leaderboardSchema, {
      p_scope: data.scope,
      p_week: data.week,
      p_league: data.league,
      p_limit: data.limit,
      p_offset: data.offset,
    }),
  );

export const getArenaSeasonLeaderboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        seasonId: uuid,
        league,
        limit: z.number().int().min(1).max(50).default(20),
        offset: z.number().int().min(0).max(1000).default(0),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) =>
    arenaRpc(context.supabase, "arena_season_leaderboard", seasonLeaderboardSchema, {
      p_season_id: data.seasonId,
      p_league: data.league,
      p_limit: data.limit,
      p_offset: data.offset,
    }),
  );

export const getArenaSeasonStandings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        seasonId: uuid.nullable().default(null),
        league: league.nullable().default(null),
        limit: z.number().int().min(1).max(50).default(20),
        offset: z.number().int().min(0).max(1000).default(0),
      })
      .parse(input),
  )
  .handler(async ({ context, data }): Promise<ArenaResult<ArenaSeasonStandings>> =>
    arenaRpc(context.supabase, "arena_season_standings", seasonStandingsSchema, {
      p_season_id: data.seasonId,
      p_league: data.league,
      p_limit: data.limit,
      p_offset: data.offset,
    }),
  );

export const getArenaLeagues = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaLeague[]>> =>
    arenaRpc(context.supabase, "arena_leagues", z.array(league)),
  );

export const getArenaSeason = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ seasonId: uuid.nullable().default(null) }).parse(input),
  )
  .handler(
    async ({
      context,
      data,
    }): Promise<ArenaResult<{ season: ArenaSeason | null; myResult: ArenaSeasonResult | null }>> =>
      arenaRpc(
        context.supabase,
        "arena_season_info",
        z.object({
          season: seasonSchema.nullable(),
          myResult: seasonResultSchema.nullable(),
        }),
        { p_season_id: data.seasonId },
      ),
  );

export const getArenaFriends = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaFriend[]>> =>
    arenaRpc(context.supabase, "arena_social", z.array(friendSchema), { p_action: "list" }),
  );

export const getArenaBlockedUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({ context }): Promise<ArenaResult<Array<{ userId: string; handle: string | null }>>> =>
      arenaRpc(
        context.supabase,
        "arena_social",
        z.array(z.object({ userId: uuid, handle: handle.nullable() })),
        { p_action: "blocked" },
      ),
  );

export const searchArenaUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ prefix: handle }).parse(input))
  .handler(
    async ({ context, data }): Promise<ArenaResult<Array<{ userId: string; handle: string }>>> =>
      arenaRpc(context.supabase, "arena_social", z.array(z.object({ userId: uuid, handle })), {
        p_action: "search",
        p_query: data.prefix,
      }),
  );

const socialActionSchema = z.enum(["request", "accept", "decline", "remove", "block", "unblock"]);

const runSocialAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    targetInput.extend({ action: socialActionSchema }).parse(input),
  )
  .handler(async ({ context, data }): Promise<ArenaResult<{ status: string }>> =>
    arenaRpc(context.supabase, "arena_social", statusSchema, {
      p_action: data.action,
      p_target: data.userId,
    }),
  );

function socialAction(action: z.infer<typeof socialActionSchema>) {
  return ({ data }: { data: z.input<typeof targetInput> }) =>
    runSocialAction({ data: { ...data, action } });
}

export const sendFriendRequest = socialAction("request");
export const acceptFriendRequest = socialAction("accept");
export const declineFriendRequest = socialAction("decline");
export const removeArenaFriend = socialAction("remove");
export const blockArenaUser = socialAction("block");
export const unblockArenaUser = socialAction("unblock");

export const respondFriendRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: uuid,
        decision: z.enum(["accept", "decline"]),
      })
      .parse(input),
  )
  .handler(async ({ context, data }): Promise<ArenaResult<{ status: string }>> =>
    arenaRpc(context.supabase, "arena_social", statusSchema, {
      p_action: data.decision,
      p_target: data.userId,
    }),
  );

export const getArenaDuels = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaDuel[]>> =>
    arenaRpc(context.supabase, "arena_duel", z.array(duelSchema), { p_action: "list" }),
  );

export const createArenaDuel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        opponentId: uuid,
        goalMinutes: z.number().int().min(5).max(240),
        durationHours: z.number().int().min(1).max(168),
      })
      .parse(input),
  )
  .handler(async ({ context, data }): Promise<ArenaResult<ArenaDuel>> =>
    arenaRpc(context.supabase, "arena_duel", duelSchema, {
      p_action: "create",
      p_opponent: data.opponentId,
      p_goal_minutes: data.goalMinutes,
      p_duration_hours: data.durationHours,
    }),
  );

const duelActionSchema = z.enum(["accept", "decline", "cancel", "finish"]);

const runDuelAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ duelId: uuid, action: duelActionSchema }).parse(input),
  )
  .handler(async ({ context, data }): Promise<ArenaResult<ArenaDuel>> =>
    arenaRpc(context.supabase, "arena_duel", duelSchema, {
      p_action: data.action,
      p_duel_id: data.duelId,
    }),
  );

function duelAction(action: z.infer<typeof duelActionSchema>) {
  return ({ data }: { data: { duelId: string } }) => runDuelAction({ data: { ...data, action } });
}

export const acceptArenaDuel = duelAction("accept");
export const declineArenaDuel = duelAction("decline");
export const cancelArenaDuel = duelAction("cancel");
export const finishArenaDuel = duelAction("finish");

export const respondArenaDuel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        duelId: uuid,
        decision: z.enum(["accept", "decline"]),
      })
      .parse(input),
  )
  .handler(async ({ context, data }): Promise<ArenaResult<ArenaDuel>> =>
    arenaRpc(context.supabase, "arena_duel", duelSchema, {
      p_action: data.decision,
      p_duel_id: data.duelId,
    }),
  );

export const getArenaRewards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaReward[]>> =>
    arenaRpc(context.supabase, "arena_rewards_for_user", z.array(rewardSchema)),
  );
