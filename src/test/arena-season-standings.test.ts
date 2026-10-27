import { describe, expect, it } from "vitest";
import type { ArenaSeasonStandings } from "@/lib/arena/contracts";
import {
  seasonEligibilityMessages,
  standingZoneForRank,
  zoneBadgeLabel,
} from "@/lib/arena/season-standings";

function standings(overrides: Partial<ArenaSeasonStandings> = {}): ArenaSeasonStandings {
  return {
    seasonId: "11111111-1111-4111-8111-111111111111",
    league: "bronze",
    startsAt: "2026-11-09T00:00:00Z",
    endsAt: "2026-11-23T00:00:00Z",
    limit: 20,
    offset: 0,
    pointsPerMinute: 1,
    minimumPromotionPoints: 300,
    leagueSize: 10,
    promotionSlots: 2,
    relegationSlots: 1,
    bandMinParticipants: 7,
    bandMaxParticipants: 11,
    visibleTotal: 10,
    myRank: 3,
    myPoints: 299,
    pointsToEligibility: 1,
    rows: [],
    ...overrides,
  };
}

describe("season standings presentation", () => {
  it("explica elegibilidade em 299 e 300 pontos sem prometer promoção", () => {
    const short = seasonEligibilityMessages(standings({ myPoints: 299, pointsToEligibility: 1 }));
    expect(short[0]).toMatch(/Faltam 1 pontos para ficar elegível à promoção/);
    expect(short.at(-1)).toMatch(/ainda pode mudar até o encerramento/);
    expect(short.join(" ")).not.toMatch(/Promoção garantida/i);

    const ready = seasonEligibilityMessages(
      standings({ myPoints: 300, pointsToEligibility: 0, promotionSlots: 2 }),
    );
    expect(ready[0]).toBe("Você atingiu o mínimo de pontos para disputar uma vaga");
    expect(ready.join(" ")).not.toMatch(/Promoção garantida/i);
  });

  it("trata Bronze com vagas e Mestre sem promoção usando os totais do backend", () => {
    const bronze = standings({
      league: "bronze",
      leagueSize: 5,
      promotionSlots: 1,
      relegationSlots: 0,
      myRank: 1,
    });
    expect(standingZoneForRank(1, bronze)).toBe("promotion");
    expect(standingZoneForRank(5, bronze)).toBe("middle");
    expect(zoneBadgeLabel("promotion")).toBe("Projeção de promoção");

    const mestre = standings({
      league: "mestre",
      leagueSize: 8,
      promotionSlots: 0,
      relegationSlots: 2,
      myRank: 8,
      myPoints: 300,
      pointsToEligibility: 0,
    });
    expect(standingZoneForRank(8, mestre)).toBe("relegation");
    expect(standingZoneForRank(1, mestre)).toBe("middle");
    expect(seasonEligibilityMessages(mestre)[0]).toMatch(/não há vagas de promoção/);
  });

  it("mostra vagas inexistentes em ligas pequenas sem inventar faixas", () => {
    const tiny = standings({
      leagueSize: 2,
      promotionSlots: 0,
      relegationSlots: 0,
      bandMinParticipants: 1,
      bandMaxParticipants: 3,
      myRank: 1,
      myPoints: 300,
      pointsToEligibility: 0,
    });
    expect(standingZoneForRank(1, tiny)).toBe("middle");
    expect(standingZoneForRank(null, tiny)).toBe("none");
    expect(seasonEligibilityMessages(tiny)[0]).toMatch(/não há vagas de promoção/);
  });

  it("projeta promoção e rebaixamento só com promotionSlots e relegationSlots", () => {
    const board = standings({ leagueSize: 12, promotionSlots: 2, relegationSlots: 2 });
    expect(standingZoneForRank(2, board)).toBe("promotion");
    expect(standingZoneForRank(3, board)).toBe("middle");
    expect(standingZoneForRank(11, board)).toBe("relegation");
    expect(zoneBadgeLabel("relegation")).toBe("Projeção de rebaixamento");
  });
});
