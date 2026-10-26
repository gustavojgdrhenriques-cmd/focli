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
  return { ok: true, value: data as T };
}

const uuid = z.string().uuid();
const handle = z.string().regex(/^[a-z0-9_]{3,20}$/);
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
  league: z.enum(["bronze", "prata", "ouro", "diamante", "mestre"]).nullable().default(null),
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).max(1000).default(0),
});

export const getArenaOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaOverview>> =>
    arenaRpc(context.supabase, "arena_overview"),
  );

export const setArenaMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => memberInput.parse(input))
  .handler(async ({ context, data }) =>
    arenaRpc<ArenaMember>(context.supabase, "arena_member", {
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
    arenaRpc(context.supabase, "arena_rankings", {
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
        league: z.enum(["bronze", "prata", "ouro", "diamante", "mestre"]),
        limit: z.number().int().min(1).max(50).default(20),
        offset: z.number().int().min(0).max(1000).default(0),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) =>
    arenaRpc<ArenaSeasonLeaderboard>(context.supabase, "arena_season_leaderboard", {
      p_season_id: data.seasonId,
      p_league: data.league,
      p_limit: data.limit,
      p_offset: data.offset,
    }),
  );

export const getArenaLeagues = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaLeague[]>> =>
    arenaRpc(context.supabase, "arena_leagues"),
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
      arenaRpc(context.supabase, "arena_season_info", { p_season_id: data.seasonId }),
  );

export const getArenaFriends = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaFriend[]>> =>
    arenaRpc(context.supabase, "arena_social", { p_action: "list" }),
  );

export const searchArenaUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ prefix: handle }).parse(input))
  .handler(
    async ({ context, data }): Promise<ArenaResult<Array<{ userId: string; handle: string }>>> =>
      arenaRpc(context.supabase, "arena_social", { p_action: "search", p_query: data.prefix }),
  );

function socialAction(action: "request" | "accept" | "decline" | "remove" | "block" | "unblock") {
  return createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) => targetInput.parse(input))
    .handler(async ({ context, data }): Promise<ArenaResult<{ status: string }>> =>
      arenaRpc(context.supabase, "arena_social", { p_action: action, p_target: data.userId }),
    );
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
    arenaRpc(context.supabase, "arena_social", { p_action: data.decision, p_target: data.userId }),
  );

export const getArenaDuels = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaDuel[]>> =>
    arenaRpc(context.supabase, "arena_duel", { p_action: "list" }),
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
    arenaRpc(context.supabase, "arena_duel", {
      p_action: "create",
      p_opponent: data.opponentId,
      p_goal_minutes: data.goalMinutes,
      p_duration_hours: data.durationHours,
    }),
  );

function duelAction(action: "accept" | "decline" | "cancel" | "finish") {
  return createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((input: unknown) => z.object({ duelId: uuid }).parse(input))
    .handler(async ({ context, data }): Promise<ArenaResult<ArenaDuel>> =>
      arenaRpc(context.supabase, "arena_duel", { p_action: action, p_duel_id: data.duelId }),
    );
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
    arenaRpc(context.supabase, "arena_duel", { p_action: data.decision, p_duel_id: data.duelId }),
  );

export const getArenaRewards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArenaResult<ArenaReward[]>> =>
    arenaRpc(context.supabase, "arena_rewards_for_user"),
  );
