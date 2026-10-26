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
          userId: "11111111-1111-4111-8111-111111111111",
          handle: "ana",
          league: "diamante",
          minutes: 40,
          points: 40,
          rank: 1,
        },
      ],
      total: 80,
      myRank: 1,
    };
    const board = adaptLeaderboard(dto, "11111111-1111-4111-8111-111111111111");
    expect(board.scope).toBe("friends");
    expect(board.entries[0]?.user.leagueId).toBe("diamante");
    expect(board.currentUserRank).toBe(1);
    expect(board.total).toBe(80);
  });

  it("mostra myRank mesmo quando o usuário está fora da página", () => {
    const dto: ArenaLeaderboardDto = {
      week: "2026-10-20",
      scope: "global",
      limit: 20,
      offset: 0,
      total: 120,
      myRank: 42,
      rows: [
        {
          userId: "22222222-2222-4222-8222-222222222222",
          handle: "bia",
          league: "ouro",
          minutes: 10,
          points: 10,
          rank: 1,
        },
      ],
    };
    const board = adaptLeaderboard(dto, "33333333-3333-4333-8333-333333333333");
    expect(board.currentUserRank).toBe(42);
    expect(board.entries.some((entry) => entry.isCurrentUser)).toBe(false);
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
    expect(adaptDuel(base, "me").myProgressMinutes).toBeNull();
    expect(adaptDuel(base, "me", new Map([["them", "bia"]])).opponent.displayName).toBe("bia");
    expect(adaptDuel({ ...base, status: "cancelled" }, "me").status).toBe("cancelled");
    expect(adaptDuel({ ...base, status: "expired" }, "me").status).toBe("expired");
    const lists = adaptDuels(
      [
        base,
        { ...base, id: "d2", status: "active" },
        { ...base, id: "d3", status: "completed" },
        { ...base, id: "d4", status: "expired" },
      ],
      "me",
    );
    expect(lists.pending).toHaveLength(1);
    expect(lists.active).toHaveLength(1);
    expect(lists.history).toHaveLength(2);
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
        code: "first_focus",
        kind: "medal",
        label: "Primeiro foco validado",
        description: "Primeira sessão competitiva com minutos elegíveis.",
        unlockRule: "1 sessão competitiva validada",
        unlocked: true,
        grantedAt: "2026-10-26T12:00:00Z",
      },
      {
        code: "seven_days",
        kind: "medal",
        label: "Sete dias de constância",
        description: "Foco elegível em sete dias UTC consecutivos.",
        unlockRule: "7 dias consecutivos com foco competitivo validado",
        unlocked: false,
        grantedAt: null,
      },
    ];
    const { items, future } = adaptRewards(granted);
    expect(items).toHaveLength(4);
    expect(items.map((item) => item.id)).toEqual([
      "first_focus",
      "seven_days",
      "duel_winner",
      "league_promotion",
    ]);
    expect(items.filter((item) => item.unlocked)).toHaveLength(1);
    expect(items.find((item) => item.id === "seven_days")?.unlocked).toBe(false);
    expect(items.find((item) => item.id === "seven_days")?.grantedAt).toBeNull();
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
