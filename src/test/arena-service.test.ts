import { beforeEach, describe, expect, it, vi } from "vitest";
import { LEAGUE_DEFINITIONS, isArenaSection } from "@/lib/arena/constants";

const fns = vi.hoisted(() => ({
  getArenaOverview: vi.fn(),
  getArenaLeaderboard: vi.fn(),
  getArenaDuels: vi.fn(),
  getArenaFriends: vi.fn(),
  getArenaBlockedUsers: vi.fn(),
  getArenaLeagues: vi.fn(),
  getArenaSeason: vi.fn(),
  getArenaSeasonLeaderboard: vi.fn(),
  getArenaSeasonStandings: vi.fn(),
  getArenaRewards: vi.fn(),
  setArenaMember: vi.fn(),
  searchArenaUsers: vi.fn(),
  sendFriendRequest: vi.fn(),
  respondFriendRequest: vi.fn(),
  removeArenaFriend: vi.fn(),
  blockArenaUser: vi.fn(),
  unblockArenaUser: vi.fn(),
  createArenaDuel: vi.fn(),
  acceptArenaDuel: vi.fn(),
  declineArenaDuel: vi.fn(),
  cancelArenaDuel: vi.fn(),
  finishArenaDuel: vi.fn(),
}));

vi.mock("@/lib/arena.functions", () => fns);

import { arenaService } from "@/lib/arena/service";
import { ARENA_NO_SEASON_MESSAGE, ARENA_SIGN_IN_MESSAGE } from "@/lib/arena/types";

const emptyOverview = {
  member: null,
  weeklyMinutes: 0,
  pendingRequests: 0,
  season: null,
};

const emptyBoard = {
  week: "2026-10-20",
  scope: "global" as const,
  limit: 20,
  offset: 0,
  total: 0,
  myRank: null,
  rows: [],
};

describe("arenaService", () => {
  beforeEach(() => {
    for (const fn of Object.values(fns)) fn.mockReset();
    fns.getArenaOverview.mockResolvedValue({ ok: true, value: emptyOverview });
    fns.getArenaLeaderboard.mockResolvedValue({ ok: true, value: emptyBoard });
    fns.getArenaDuels.mockResolvedValue({ ok: true, value: [] });
    fns.getArenaFriends.mockResolvedValue({ ok: true, value: [] });
    fns.getArenaBlockedUsers.mockResolvedValue({ ok: true, value: [] });
    fns.getArenaLeagues.mockResolvedValue({
      ok: true,
      value: ["bronze", "prata", "ouro", "diamante", "mestre"],
    });
    fns.getArenaSeason.mockResolvedValue({ ok: true, value: { season: null, myResult: null } });
    fns.getArenaRewards.mockResolvedValue({
      ok: true,
      value: [
        {
          code: "first_focus",
          kind: "medal",
          label: "Primeiro foco validado",
          description: "Primeira sessão.",
          unlockRule: "1 sessão",
          unlocked: false,
          grantedAt: null,
        },
        {
          code: "seven_days",
          kind: "medal",
          label: "Sete dias",
          description: "Sete dias.",
          unlockRule: "7 dias",
          unlocked: false,
          grantedAt: "2026-10-26T00:00:00Z",
        },
      ],
    });
  });

  it("não chama o backend para visitante e não inventa pontuação", async () => {
    const result = await arenaService.getOverview(null);
    expect(fns.getArenaOverview).not.toHaveBeenCalled();
    expect(result.status).toBe("empty");
    expect(result.message).toBe(ARENA_SIGN_IN_MESSAGE);
    expect(result.data?.member).toBeNull();
    expect(result.data?.competitiveScore).toBeNull();
    expect(result.data?.rankingPreview).toEqual([]);
  });

  it("liga a visão geral ao overview e usa myRank fora da página", async () => {
    fns.getArenaLeaderboard.mockResolvedValue({
      ok: true,
      value: {
        ...emptyBoard,
        total: 90,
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
      },
    });
    const result = await arenaService.getOverview("user-1");
    expect(fns.getArenaOverview).toHaveBeenCalledOnce();
    expect(fns.getArenaLeaderboard).toHaveBeenCalledOnce();
    expect(result.message).toBe(ARENA_NO_SEASON_MESSAGE);
    expect(result.data?.weeklyRank).toBe(42);
    expect(result.data?.competitiveScore).toBeNull();
  });

  it("expõe Diamante e avisa quando não há temporada ativa", async () => {
    const guest = await arenaService.getLeagues(null);
    expect(fns.getArenaLeagues).not.toHaveBeenCalled();
    expect(guest.data?.leagues.map((league) => league.id)).toEqual(
      LEAGUE_DEFINITIONS.map((league) => league.id),
    );
    expect(guest.data?.leagues.some((league) => league.label === "Platina")).toBe(false);

    const result = await arenaService.getLeagues("user-1");
    expect(result.data?.leagues.some((league) => league.id === "diamante")).toBe(true);
    expect(result.data?.season).toBeNull();
    expect(result.message).toBe(ARENA_NO_SEASON_MESSAGE);
    expect(result.data?.progress.progressRatio).toBeNull();
  });

  it("só oferece escopos reais de ranking semanal", async () => {
    for (const scope of ["global", "friends", "league"] as const) {
      fns.getArenaLeaderboard.mockResolvedValue({
        ok: true,
        value: { ...emptyBoard, scope },
      });
      const board = await arenaService.getRanking("user-1", scope);
      if (scope === "league") {
        expect(board.message).toBe("Entre na Arena para ver o ranking da sua liga.");
        expect(board.data?.entries).toEqual([]);
      } else {
        expect(board.data?.scope).toBe(scope);
        expect(board.data?.entries).toEqual([]);
      }
    }
  });

  it("mantém classificação acumulada separada do ranking semanal e não promete promoção", async () => {
    const guest = await arenaService.getSeasonStandings(null);
    expect(guest.data).toBeNull();
    expect(fns.getArenaSeasonStandings).not.toHaveBeenCalled();
    const standings = {
      seasonId: "11111111-1111-4111-8111-111111111111",
      league: "bronze" as const,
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
      visibleTotal: 4,
      myRank: 2,
      myPoints: 300,
      pointsToEligibility: 0,
      rows: [],
    };
    fns.getArenaSeasonStandings.mockResolvedValue({ ok: true, value: standings });
    const result = await arenaService.getSeasonStandings("user-1");
    expect(result.data).toEqual(standings);
    expect(fns.getArenaSeasonStandings).toHaveBeenCalledWith({
      data: { seasonId: null, league: null, limit: 20, offset: 0 },
    });
    expect(fns.getArenaLeaderboard).not.toHaveBeenCalled();
    fns.getArenaSeasonStandings.mockResolvedValue({
      ok: false,
      code: "INVALID_INPUT",
      message: "Sem temporada ativa",
    });
    expect((await arenaService.getSeasonStandings("user-1")).status).toBe("empty");
    fns.getArenaSeasonStandings.mockResolvedValue({ ok: true, value: standings });
    await arenaService.getSeasonStandings("user-1", { limit: 20, offset: 40 });
    expect(fns.getArenaSeasonStandings).toHaveBeenLastCalledWith({
      data: { seasonId: null, league: null, limit: 20, offset: 40 },
    });
  });

  it("não trata recompensa bloqueada como conquistada", async () => {
    const rewards = await arenaService.getRewards("user-1");
    expect(rewards.data?.items).toHaveLength(4);
    expect(rewards.data?.items.every((item) => item.unlocked === false)).toBe(true);
    expect(rewards.data?.items.find((item) => item.id === "seven_days")?.grantedAt).toBeNull();
    expect(rewards.data?.future.every((item) => item.source === "future" && !item.unlocked)).toBe(
      true,
    );
  });

  it("envia adesão com privacidade explícita e propaga erro de duelo", async () => {
    fns.setArenaMember.mockResolvedValue({
      ok: true,
      value: {
        handle: "ana_focli",
        league: "bronze",
        discoverable: false,
        rankedVisible: false,
        allowDuels: false,
      },
    });
    const enroll = await arenaService.enroll({
      handle: "ana_focli",
      discoverable: false,
      rankedVisible: false,
      allowDuels: false,
    });
    expect(enroll.status).toBe("ready");
    expect(fns.setArenaMember).toHaveBeenCalledWith({
      data: {
        handle: "ana_focli",
        discoverable: false,
        rankedVisible: false,
        allowDuels: false,
      },
    });

    fns.createArenaDuel.mockResolvedValue({
      ok: false,
      code: "INVALID_INPUT",
      message: "A operação da Arena não pôde ser concluída.",
    });
    const duel = await arenaService.createDuel({
      opponentId: "22222222-2222-4222-8222-222222222222",
      goalMinutes: 25,
      durationHours: 24,
    });
    expect(duel.status).toBe("error");
  });

  it("não pesquisa handle curto e valida seções", async () => {
    const search = await arenaService.searchUsers("user-1", "ab");
    expect(search.status).toBe("error");
    expect(fns.searchArenaUsers).not.toHaveBeenCalled();
    expect(isArenaSection("inicio")).toBe(true);
    expect(isArenaSection("ranking")).toBe(true);
    expect(isArenaSection("xls")).toBe(false);
  });

  it("lista bloqueios próprios e permite desfazer o bloqueio", async () => {
    fns.getArenaBlockedUsers.mockResolvedValue({
      ok: true,
      value: [{ userId: "22222222-2222-4222-8222-222222222222", handle: null }],
    });
    const listed = await arenaService.getBlockedUsers("user-1");
    expect(listed.data).toEqual([
      { id: "22222222-2222-4222-8222-222222222222", displayName: "Participante" },
    ]);
    fns.blockArenaUser.mockResolvedValue({ ok: true, value: { status: "blocked" } });
    fns.unblockArenaUser.mockResolvedValue({ ok: true, value: { status: "unblocked" } });
    expect((await arenaService.blockUser("22222222-2222-4222-8222-222222222222")).status).toBe(
      "ready",
    );
    expect((await arenaService.unblockUser("22222222-2222-4222-8222-222222222222")).status).toBe(
      "ready",
    );
    expect(fns.blockArenaUser).toHaveBeenCalledWith({
      data: { userId: "22222222-2222-4222-8222-222222222222" },
    });
    const guest = await arenaService.getBlockedUsers(null);
    expect(guest.data).toEqual([]);
  });
});
