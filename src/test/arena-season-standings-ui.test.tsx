import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeasonStandingsPanel } from "@/components/arena/SeasonStandingsPanel";
import { ArenaRefreshProvider } from "@/lib/arena/use-arena-data";
import type { ArenaSeasonStandings } from "@/lib/arena/contracts";

const fns = vi.hoisted(() => ({
  getArenaOverview: vi.fn(),
  getArenaSeasonStandings: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

vi.mock("@/lib/arena.functions", () => ({
  getArenaOverview: fns.getArenaOverview,
  getArenaSeasonStandings: fns.getArenaSeasonStandings,
  getArenaLeaderboard: vi.fn(),
  getArenaDuels: vi.fn(async () => ({ ok: true, value: [] })),
  getArenaFriends: vi.fn(async () => ({ ok: true, value: [] })),
}));

function baseStandings(overrides: Partial<ArenaSeasonStandings> = {}): ArenaSeasonStandings {
  return {
    seasonId: "11111111-1111-4111-8111-111111111111",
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
    visibleTotal: 4,
    myRank: 1,
    myPoints: 300,
    pointsToEligibility: 0,
    rows: [
      {
        userId: "user-ana",
        handle: "ana_focli",
        league: "bronze",
        minutes: 300,
        points: 300,
        rank: 1,
        reachedAt: "2026-11-10T12:00:00Z",
      },
      {
        userId: "user-bob",
        handle: "bob_arena",
        league: "bronze",
        minutes: 280,
        points: 280,
        rank: 2,
        reachedAt: "2026-11-11T12:00:00Z",
      },
    ],
    ...overrides,
  };
}

function enrolledOverview(seasonName = "Temporada 1 — Ascensão") {
  return {
    ok: true as const,
    value: {
      member: {
        handle: "ana_focli",
        league: "bronze" as const,
        discoverable: false,
        rankedVisible: true,
        allowDuels: false,
      },
      weeklyMinutes: 40,
      pendingRequests: 0,
      season: {
        id: "11111111-1111-4111-8111-111111111111",
        name: seasonName,
        endsAt: "2026-11-23T00:00:00Z",
        ruleVersion: 100,
      },
    },
  };
}

function renderPanel(userId: string | null = "user-ana") {
  return render(
    <ArenaRefreshProvider>
      <SeasonStandingsPanel userId={userId} />
    </ArenaRefreshProvider>,
  );
}

describe("SeasonStandingsPanel", () => {
  beforeEach(() => {
    fns.getArenaOverview.mockReset();
    fns.getArenaSeasonStandings.mockReset();
  });
  afterEach(cleanup);

  it("mostra temporada ativa com elegibilidade e projeção sem garantir promoção", async () => {
    fns.getArenaOverview.mockResolvedValue(enrolledOverview());
    fns.getArenaSeasonStandings.mockResolvedValue({
      ok: true,
      value: baseStandings({ visibleTotal: 2 }),
    });
    renderPanel();
    await waitFor(() => {
      expect(screen.getByText("Temporada 1 — Ascensão")).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Classificação ao vivo" })).toBeInTheDocument();
    expect(screen.getByText("Bronze")).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getAllByText("300 pts").length).toBeGreaterThan(0);
    expect(
      screen.getByText("Você atingiu o mínimo de pontos para disputar uma vaga"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("A posição ainda pode mudar até o encerramento da temporada."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Promoção garantida/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("Projeção de promoção").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Página anterior da classificação")).toBeDisabled();
    expect(screen.getByLabelText("Próxima página da classificação")).toBeDisabled();
  });

  it("separa ausência de temporada e ausência de adesão", async () => {
    fns.getArenaOverview.mockResolvedValue({
      ok: true,
      value: { member: null, weeklyMinutes: 0, pendingRequests: 0, season: null },
    });
    fns.getArenaSeasonStandings.mockResolvedValue({
      ok: false,
      code: "INVALID_INPUT",
      message: "Sem temporada",
    });
    renderPanel();
    await waitFor(() => {
      expect(screen.getByText("Sem adesão competitiva")).toBeInTheDocument();
    });

    cleanup();
    fns.getArenaOverview.mockResolvedValue({
      ok: true,
      value: {
        member: {
          handle: "ana_focli",
          league: "bronze",
          discoverable: false,
          rankedVisible: true,
          allowDuels: false,
        },
        weeklyMinutes: 0,
        pendingRequests: 0,
        season: null,
      },
    });
    fns.getArenaSeasonStandings.mockResolvedValue({
      ok: false,
      code: "INVALID_INPUT",
      message: "Sem temporada",
    });
    renderPanel();
    await waitFor(() => {
      expect(screen.getByText("Não há temporada ativa.")).toBeInTheDocument();
    });
  });

  it("mantém myRank fora da página e pagina a classificação", async () => {
    fns.getArenaOverview.mockResolvedValue(enrolledOverview());
    fns.getArenaSeasonStandings.mockImplementation(
      async (args?: { data?: { offset?: number } }) => {
        const offset = args?.data?.offset ?? 0;
        if (offset === 0) {
          return {
            ok: true,
            value: baseStandings({
              myRank: 42,
              myPoints: 299,
              pointsToEligibility: 1,
              leagueSize: 50,
              promotionSlots: 3,
              relegationSlots: 3,
              visibleTotal: 40,
              offset: 0,
              rows: [
                {
                  userId: "user-bob",
                  handle: "bob_arena",
                  league: "bronze",
                  minutes: 500,
                  points: 500,
                  rank: 1,
                  reachedAt: null,
                },
              ],
            }),
          };
        }
        return {
          ok: true,
          value: baseStandings({
            myRank: 42,
            myPoints: 299,
            pointsToEligibility: 1,
            leagueSize: 50,
            visibleTotal: 40,
            offset: 20,
            rows: [
              {
                userId: "user-ana",
                handle: "ana_focli",
                league: "bronze",
                minutes: 299,
                points: 299,
                rank: 42,
                reachedAt: null,
              },
            ],
          }),
        };
      },
    );
    renderPanel();
    await waitFor(() => {
      expect(screen.getByText("#42")).toBeInTheDocument();
    });
    expect(screen.getByText(/Sua colocação oficial é #42/)).toBeInTheDocument();
    expect(screen.getByText(/Faltam 1 pontos para ficar elegível à promoção/)).toBeInTheDocument();
    const next = screen.getByLabelText("Próxima página da classificação");
    expect(next).toBeEnabled();
    fireEvent.click(next);
    await waitFor(() => {
      expect(fns.getArenaSeasonStandings).toHaveBeenCalledWith({
        data: { seasonId: null, league: null, limit: 20, offset: 20 },
      });
    });
    await waitFor(() => {
      expect(screen.getByText("@ana_focli")).toBeInTheDocument();
    });
    expect(
      within(screen.getByText("@ana_focli").closest("li")!).getByText("você"),
    ).toBeInTheDocument();
  });

  it("orienta visitante sem inventar números", async () => {
    renderPanel(null);
    expect(screen.getByText(/Entre na sua conta para participar da Arena/i)).toBeInTheDocument();
    expect(fns.getArenaSeasonStandings).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Classificação ao vivo" })).toBeInTheDocument();
    });
  });
});
