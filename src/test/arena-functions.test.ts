import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (input: unknown) => input;
    const chain = {
      middleware: () => chain,
      inputValidator: (fn: typeof validate) => {
        validate = fn;
        return chain;
      },
      handler: (fn: (args: unknown) => unknown) => (args: { data?: unknown; context: unknown }) =>
        fn({ ...args, data: validate(args.data) }),
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));

import {
  createArenaDuel,
  getArenaBlockedUsers,
  getArenaDuels,
  getArenaRewards,
  getArenaSeasonStandings,
  respondArenaDuel,
} from "@/lib/arena.functions";

const alice = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const bob = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const duel = {
  id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
  inviter: alice,
  opponent: bob,
  goal_minutes: 20,
  duration_hours: 1,
  status: "invited",
  invited_at: "2026-10-26T12:00:00Z",
  accepted_at: null,
  ends_at: null,
  finalized_at: null,
  inviter_minutes: null,
  opponent_minutes: null,
  winner: null,
};
let rpcData: unknown = duel;
let rpcName = "";
let rpcArgs: Record<string, unknown> | undefined;
const context = {
  supabase: {
    rpc: async (name: string, args?: Record<string, unknown>) => {
      rpcName = name;
      rpcArgs = args;
      return { data: rpcData, error: null };
    },
  },
};
const invoke = async (fn: unknown, data?: unknown) =>
  (fn as (args: unknown) => Promise<unknown>)({ context, data });

describe("Arena server contract over SQL-shaped RPC responses", () => {
  it("preserves all persisted duel fields and statuses", async () => {
    rpcData = [{ ...duel, status: "expired", finalized_at: "2026-10-28T13:00:00Z" }];
    expect(await invoke(getArenaDuels)).toMatchObject({ ok: true, value: rpcData });
    expect(rpcName).toBe("arena_duel");
    expect(rpcArgs).toEqual({ p_action: "list" });
  });

  it("rejects a malformed duel response and sends no client supplied owner", async () => {
    rpcData = { ...duel, opponent_minutes: undefined };
    expect(
      await invoke(createArenaDuel, {
        opponentId: bob,
        goalMinutes: 20,
        durationHours: 1,
        userId: alice,
      }),
    ).toMatchObject({ ok: false, code: "UNAVAILABLE" });
    expect(rpcArgs).toEqual({
      p_action: "create",
      p_opponent: bob,
      p_goal_minutes: 20,
      p_duration_hours: 1,
    });
  });

  it("accepts only a typed response decision and returns the database status", async () => {
    rpcData = {
      ...duel,
      status: "active",
      accepted_at: "2026-10-26T12:05:00Z",
      ends_at: "2026-10-26T13:05:00Z",
    };
    expect(await invoke(respondArenaDuel, { duelId: duel.id, decision: "accept" })).toMatchObject({
      ok: true,
      value: { status: "active" },
    });
    expect(rpcArgs).toEqual({ p_action: "accept", p_duel_id: duel.id });
    await expect(invoke(respondArenaDuel, { duelId: duel.id, decision: "win" })).rejects.toThrow();
  });

  it("returns a complete reward catalog with locked items", async () => {
    rpcData = [
      {
        code: "first_focus",
        kind: "medal",
        label: "Primeiro foco validado",
        description: "Primeira sessão.",
        unlockRule: "1 sessão",
        unlocked: false,
        grantedAt: null,
      },
    ];
    expect(await invoke(getArenaRewards)).toMatchObject({ ok: true, value: rpcData });
    rpcData = [
      {
        code: "first_focus",
        kind: "medal",
        label: "Primeiro foco validado",
        unlocked: true,
        grantedAt: "2026-10-26T12:00:00Z",
      },
    ];
    expect(await invoke(getArenaRewards)).toMatchObject({ ok: false, code: "UNAVAILABLE" });
  });

  it("reads only the authenticated account's blocked list through the social RPC", async () => {
    rpcData = [{ userId: bob, handle: null }];
    expect(await invoke(getArenaBlockedUsers)).toEqual({ ok: true, value: rpcData });
    expect(rpcName).toBe("arena_social");
    expect(rpcArgs).toEqual({ p_action: "blocked" });
  });

  it("validates the live season contract without accepting a client-supplied owner", async () => {
    const seasonId = "11111111-1111-4111-8111-111111111111";
    rpcData = {
      seasonId,
      league: "bronze",
      startsAt: "2026-11-09T00:00:00Z",
      endsAt: "2026-11-23T00:00:00Z",
      limit: 20,
      offset: 0,
      pointsPerMinute: 1,
      minimumPromotionPoints: 300,
      leagueSize: 4,
      promotionSlots: 1,
      relegationSlots: 0,
      bandMinParticipants: 4,
      bandMaxParticipants: 6,
      visibleTotal: 3,
      myRank: 2,
      myPoints: 300,
      pointsToEligibility: 0,
      rows: [
        {
          userId: alice,
          handle: "alice_arena",
          league: "bronze",
          minutes: 300,
          points: 300,
          rank: 2,
          reachedAt: "2026-11-15T12:00:00Z",
        },
      ],
    };
    expect(
      await invoke(getArenaSeasonStandings, { seasonId, league: "bronze", userId: bob }),
    ).toMatchObject({
      ok: true,
      value: { myRank: 2, promotionSlots: 1, rows: [{ rank: 2 }] },
    });
    expect(rpcName).toBe("arena_season_standings");
    expect(rpcArgs).toEqual({
      p_season_id: seasonId,
      p_league: "bronze",
      p_limit: 20,
      p_offset: 0,
    });
    rpcData = { ...(rpcData as Record<string, unknown>), pointsToEligibility: -1 };
    expect(await invoke(getArenaSeasonStandings, { seasonId, league: "bronze" })).toMatchObject({
      ok: false,
      code: "UNAVAILABLE",
    });
  });
});
