import { describe, expect, it } from "vitest";
import { arenaService } from "@/lib/arena/service";
import { ARENA_BACKEND_MESSAGE } from "@/lib/arena/types";
import { LEAGUE_DEFINITIONS, isArenaSection } from "@/lib/arena/constants";

describe("arenaService", () => {
  it("retorna visão geral vazia sem pontuação fictícia", async () => {
    const result = await arenaService.getOverview("user-1");
    expect(result.status).toBe("empty");
    expect(result.message).toBe(ARENA_BACKEND_MESSAGE);
    expect(result.data?.competitiveScore).toBeNull();
    expect(result.data?.rankingPreview).toEqual([]);
    expect(result.data?.activeDuels).toEqual([]);
  });

  it("expõe as cinco ligas planejadas sem progresso inventado", async () => {
    const result = await arenaService.getLeagues(null);
    expect(result.status).toBe("empty");
    expect(result.data?.leagues).toHaveLength(5);
    expect(result.data?.leagues.map((l) => l.id)).toEqual(LEAGUE_DEFINITIONS.map((l) => l.id));
    expect(result.data?.progress.leagueId).toBeNull();
    expect(result.data?.progress.score).toBeNull();
  });

  it("bloqueia mutações sociais até o backend Codex", async () => {
    const invite = await arenaService.inviteFriend();
    const duel = await arenaService.createDuel();
    expect(invite.status).toBe("unavailable");
    expect(duel.status).toBe("unavailable");
  });

  it("valida seções da Arena", () => {
    expect(isArenaSection("inicio")).toBe(true);
    expect(isArenaSection("ranking")).toBe(true);
    expect(isArenaSection("xyz")).toBe(false);
  });
});
