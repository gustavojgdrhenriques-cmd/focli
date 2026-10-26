import { describe, expect, it } from "vitest";
import { LEAGUE_DEFINITIONS, isArenaSection } from "@/lib/arena/constants";
import { arenaService } from "@/lib/arena/service";
import { ARENA_BACKEND_MESSAGE } from "@/lib/arena/types";

describe("arenaService", () => {
  it("retorna visão geral vazia sem pontuação fictícia nem membro inscrito", async () => {
    const result = await arenaService.getOverview("user-1");
    expect(result.status).toBe("empty");
    expect(result.message).toBe(ARENA_BACKEND_MESSAGE);
    expect(result.data?.member).toBeNull();
    expect(result.data?.competitiveScore).toBeNull();
    expect(result.data?.rankingPreview).toEqual([]);
  });

  it("expõe as cinco ligas com Diamante e sem progresso inventado", async () => {
    const result = await arenaService.getLeagues(null);
    expect(result.status).toBe("empty");
    expect(result.data?.leagues).toHaveLength(5);
    expect(result.data?.leagues.map((l) => l.id)).toEqual(LEAGUE_DEFINITIONS.map((l) => l.id));
    expect(result.data?.leagues.some((l) => l.id === "diamante")).toBe(true);
    expect(result.data?.leagues.some((l) => l.label === "Platina")).toBe(false);
    expect(result.data?.progress.leagueId).toBeNull();
  });

  it("só oferece escopos reais de ranking semanal", async () => {
    for (const scope of ["global", "friends", "league"] as const) {
      const board = await arenaService.getRanking("u", scope);
      expect(board.data?.scope).toBe(scope);
      expect(board.data?.entries).toEqual([]);
    }
  });

  it("separa recompensas V1 das propostas futuras", async () => {
    const rewards = await arenaService.getRewards("u");
    expect(rewards.data?.items).toHaveLength(4);
    expect(rewards.data?.items.every((item) => item.source === "v1")).toBe(true);
    expect(rewards.data?.future.every((item) => item.source === "future")).toBe(true);
  });

  it("bloqueia adesão e mutações sociais até o backend Codex", async () => {
    const enroll = await arenaService.enroll({
      handle: "ana_focli",
      discoverable: false,
      rankedVisible: false,
      allowDuels: false,
    });
    expect(enroll.status).toBe("unavailable");
    expect((await arenaService.createDuel()).status).toBe("unavailable");
  });

  it("valida seções da Arena", () => {
    expect(isArenaSection("inicio")).toBe(true);
    expect(isArenaSection("ranking")).toBe(true);
    expect(isArenaSection("xyz")).toBe(false);
  });
});
