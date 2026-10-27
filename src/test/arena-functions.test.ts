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
});
