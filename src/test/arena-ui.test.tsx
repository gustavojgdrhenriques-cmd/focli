import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({
  mode: "user" as "none" | "guest" | "user" | "loading",
  sec: undefined as string | undefined,
  navigate: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    ...options,
    useSearch: () => ({ sec: harness.sec }),
    useNavigate: () => harness.navigate,
  }),
  Link: ({
    children,
    to,
    className,
    ...rest
  }: {
    children: ReactNode;
    to: string;
    className?: string;
  }) => (
    <a href={to} className={className} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: harness.mode,
    state: { profile: { display_name: "Ana" } },
    session: { user: { id: "user-ana" } },
  }),
}));

vi.mock("@/components/volta/Mascot", () => ({
  Mascot: () => <div data-testid="volti" />,
}));

vi.mock("@/lib/seo", () => ({
  pageSeo: () => ({ meta: [], links: [] }),
}));

vi.mock("@/lib/arena.functions", () => ({
  getArenaOverview: vi.fn(async () => ({
    ok: true,
    value: { member: null, weeklyMinutes: 0, pendingRequests: 0, season: null },
  })),
  getArenaLeaderboard: vi.fn(
    async (args?: { data?: { scope?: "global" | "friends" | "league" } }) => ({
      ok: true,
      value: {
        week: "2026-10-20",
        scope: args?.data?.scope ?? "global",
        limit: 20,
        offset: 0,
        total: 0,
        myRank: null,
        rows: [],
      },
    }),
  ),
  getArenaDuels: vi.fn(async () => ({ ok: true, value: [] })),
  getArenaFriends: vi.fn(async () => ({ ok: true, value: [] })),
  getArenaBlockedUsers: vi.fn(async () => ({
    ok: true,
    value: [{ userId: "22222222-2222-4222-8222-222222222222", handle: null }],
  })),
  getArenaLeagues: vi.fn(async () => ({
    ok: true,
    value: ["bronze", "prata", "ouro", "diamante", "mestre"],
  })),
  getArenaSeason: vi.fn(async () => ({ ok: true, value: { season: null, myResult: null } })),
  getArenaSeasonLeaderboard: vi.fn(),
  getArenaSeasonStandings: vi.fn(async () => ({
    ok: false,
    code: "INVALID_INPUT",
    message: "Não há temporada ativa.",
  })),
  getArenaRewards: vi.fn(async () => ({
    ok: true,
    value: [
      {
        code: "first_focus",
        kind: "medal",
        label: "Primeiro foco validado",
        description: "Primeira sessão competitiva com minutos elegíveis.",
        unlockRule: "1 sessão competitiva validada",
        unlocked: false,
        grantedAt: null,
      },
    ],
  })),
  setArenaMember: vi.fn(),
  searchArenaUsers: vi.fn(async () => ({ ok: true, value: [] })),
  sendFriendRequest: vi.fn(),
  respondFriendRequest: vi.fn(),
  removeArenaFriend: vi.fn(),
  blockArenaUser: vi.fn(),
  unblockArenaUser: vi.fn(async () => ({ ok: true, value: { status: "unblocked" } })),
  createArenaDuel: vi.fn(),
  acceptArenaDuel: vi.fn(),
  declineArenaDuel: vi.fn(),
  cancelArenaDuel: vi.fn(),
  finishArenaDuel: vi.fn(),
}));

import { Route } from "@/routes/_volta.arena";
import { unblockArenaUser } from "@/lib/arena.functions";

const ArenaPage = (Route as unknown as { component: ComponentType }).component;

describe("Arena UI", () => {
  beforeEach(() => {
    harness.mode = "user";
    harness.sec = undefined;
    harness.navigate.mockReset();
  });
  afterEach(cleanup);

  it("mostra visão geral com o mascote, adesão e estados vazios honestos", async () => {
    render(<ArenaPage />);
    expect(screen.getByRole("heading", { name: "A Arena é sua!" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Entrar na Arena/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Aparecer no ranking semanal/i)).not.toBeChecked();
    expect(screen.getByLabelText(/Permitir descoberta na busca/i)).not.toBeChecked();
    expect(screen.getByLabelText(/Permitir convites de duelo/i)).not.toBeChecked();
    await waitFor(() => {
      expect(screen.getByTestId("volti")).toBeInTheDocument();
      expect(screen.getAllByText("Sem adesão").length).toBeGreaterThan(0);
    });
    expect(screen.getByText(/Não exibimos participantes fictícios/i)).toBeInTheDocument();
  });

  it("navega entre seções e habilita a busca de amigos para quem está autenticado", async () => {
    render(<ArenaPage />);
    fireEvent.click(screen.getByRole("button", { name: /Amigos/i }));
    expect(harness.navigate).toHaveBeenCalledWith({
      to: "/arena",
      search: { sec: "amigos" },
    });

    harness.sec = "amigos";
    cleanup();
    render(<ArenaPage />);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Foco em companhia/i })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Buscar" })).toBeEnabled();
    expect(screen.getByPlaceholderText("Prefixo do handle")).toBeEnabled();
    expect(screen.getByRole("heading", { name: "Participantes bloqueados" })).toBeInTheDocument();
  });

  it("oferece reversão de um bloqueio sem revelar handle privado", async () => {
    harness.sec = "amigos";
    render(<ArenaPage />);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Participantes bloqueados" })).toBeInTheDocument();
      expect(screen.getByText("@Participante")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Desbloquear" }));
    await waitFor(() => {
      expect(unblockArenaUser).toHaveBeenCalledWith({
        data: { userId: "22222222-2222-4222-8222-222222222222" },
      });
    });
  });

  it("exibe Diamante nas ligas e separa recompensas V1 das futuras", async () => {
    harness.sec = "ligas";
    render(<ArenaPage />);
    await waitFor(() => {
      expect(screen.getByText("Bronze")).toBeInTheDocument();
      expect(screen.getByText("Diamante")).toBeInTheDocument();
      expect(screen.queryByText("Platina")).not.toBeInTheDocument();
      expect(screen.getByText("Mestre")).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Classificação ao vivo" })).toBeInTheDocument();
      expect(screen.getByText("Histórico de temporadas encerradas")).toBeInTheDocument();
    });

    cleanup();
    harness.sec = "recompensas";
    render(<ArenaPage />);
    await waitFor(() => {
      expect(screen.getByText("Recompensas V1")).toBeInTheDocument();
      expect(screen.getByText("Propostas futuras")).toBeInTheDocument();
      expect(screen.getAllByText(/Contrato V1|Proposta futura/i).length).toBeGreaterThan(0);
    });
  });

  it("ranking só oferece escopos semanais reais", async () => {
    harness.sec = "ranking";
    render(<ArenaPage />);
    await waitFor(() => {
      expect(screen.getByRole("tab", { name: /Semanal global/i })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: /^Amigos$/i })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: /Por liga/i })).toBeInTheDocument();
      expect(screen.queryByRole("tab", { name: /Ranking global$/i })).not.toBeInTheDocument();
      expect(
        screen.getByText(/classificação acumulada da temporada fica em Ligas/i),
      ).toBeInTheDocument();
    });
  });

  it("orienta visitantes a entrar antes de participar", async () => {
    harness.mode = "guest";
    render(<ArenaPage />);
    expect(screen.getByText(/modo visitante não participa/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Entrar/i })).toHaveAttribute("href", "/entrar");
    await waitFor(() => {
      expect(
        screen.getAllByText(/Entre na sua conta para participar da Arena/i).length,
      ).toBeGreaterThan(0);
    });
  });
});
