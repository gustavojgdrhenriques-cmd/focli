import { describe, expect, it } from "vitest";
import {
  adaptDuel,
  adaptDuels,
  adaptFriends,
  adaptLeaderboard,
  adaptOverview,
  adaptRewards,
  fromBackendResult,
} from "@/lib/arena/adapters";
import type {
  ArenaDuelDto,
  ArenaFriendDto,
  ArenaLeaderboardDto,
  ArenaOverviewDto,
  ArenaRewardDto,
} from "@/lib/arena/contracts";

describe("arena adapters", () => {
  it("adapta overview snake/camel e membro nulo", () => {
    const dto: ArenaOverviewDto = {
      member: null,
      weeklyMinutes: 0,
      pendingRequests: 2,
      season: null,
    };
    const overview = adaptOverview(dto);
    expect(overview.member).toBeNull();
    expect(overview.pendingRequests).toBe(2);
    expect(overview.competitiveScore).toBeNull();
  });

  it("adapta ranking semanal sem inventar histórico global", () => {
    const dto: ArenaLeaderboardDto = {
      week: "2026-10-20",
      scope: "friends",
      limit: 20,
      offset: 0,
      rows: [
        {
          userId: "u1",
          handle: "ana",
          league: "diamante",
          minutes: 40,
          points: 40,
          rank: 1,
        },
      ],
    };
    const board = adaptLeaderboard(dto, "u1");
    expect(board.scope).toBe("friends");
    expect(board.entries[0]?.user.leagueId).toBe("diamante");
    expect(board.currentUserRank).toBe(1);
  });

  it("mapeia estados de duelo invited→pending e cancelled", () => {
    const base: ArenaDuelDto = {
      id: "d1",
      inviter: "me",
      opponent: "them",
      goal_minutes: 25,
      duration_hours: 24,
      status: "invited",
      invited_at: "2026-10-26T00:00:00Z",
      accepted_at: null,
      ends_at: null,
      finalized_at: null,
      inviter_minutes: null,
      opponent_minutes: null,
      winner: null,
    };
    expect(adaptDuel(base, "me").status).toBe("pending");
    expect(adaptDuel({ ...base, status: "cancelled" }, "me").status).toBe("cancelled");
    const lists = adaptDuels(
      [base, { ...base, id: "d2", status: "active" }, { ...base, id: "d3", status: "completed" }],
      "me",
    );
    expect(lists.pending).toHaveLength(1);
    expect(lists.active).toHaveLength(1);
    expect(lists.history).toHaveLength(1);
  });

  it("separa amigos aceitos de solicitações", () => {
    const list: ArenaFriendDto[] = [
      { userId: "a", handle: "ada", status: "accepted", direction: "incoming" },
      { userId: "b", handle: "bia", status: "pending", direction: "incoming" },
      { userId: "c", handle: "cia", status: "pending", direction: "outgoing" },
    ];
    const adapted = adaptFriends(list);
    expect(adapted.friends).toHaveLength(1);
    expect(adapted.incoming).toHaveLength(1);
    expect(adapted.outgoing).toHaveLength(1);
  });

  it("diferencia recompensas V1 das propostas futuras", () => {
    const granted: ArenaRewardDto[] = [
      {
        code: "first_validated_focus",
        kind: "medal",
        label: "Primeiro foco",
        grantedAt: "2026-10-26T12:00:00Z",
      },
    ];
    const { items, future } = adaptRewards(granted);
    expect(items).toHaveLength(4);
    expect(items.filter((item) => item.unlocked)).toHaveLength(1);
    expect(future.every((item) => item.source === "future")).toBe(true);
    expect(future.every((item) => !item.unlocked)).toBe(true);
  });

  it("converte ArenaResult do backend para o modelo de UI", () => {
    const ready = fromBackendResult({ ok: true, value: { n: 1 } }, (v) => v.n);
    expect(ready).toEqual({ status: "ready", data: 1 });
    const fail = fromBackendResult(
      { ok: false, code: "UNAVAILABLE", message: "fora" },
      (v: number) => v,
    );
    expect(fail.status).toBe("unavailable");
  });
});
