import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  mode: "user" as "user" | "guest",
  manage: vi.fn(),
  remaining: vi.fn(),
  addSession: vi.fn(),
  completeMission: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    ...options,
    useSearch: () => ({}),
  }),
  Link: ({ children }: { children: React.ReactNode }) => <a href="/hoje">{children}</a>,
}));
vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: mock.mode,
    session: mock.mode === "user" ? { user: { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" } } : null,
    state: { profile: { mascot_color: "lavanda", mascot_name: "Volti" } },
    xp: 0,
    addSession: mock.addSession,
    completeMission: mock.completeMission,
  }),
}));
vi.mock("@/lib/validated-focus", () => ({
  manageValidatedFocus: (...args: unknown[]) => mock.manage(...args),
  remainingFocusSeconds: (...args: unknown[]) => mock.remaining(...args),
  countdownSecondsUntil: (endsAt: number, now: number) =>
    Math.max(0, Math.ceil((endsAt - now) / 1000)),
}));
vi.mock("@/components/volta/Mascot", () => ({ Mascot: () => <div data-testid="mascot" /> }));
vi.mock("@/components/volta/Logo", () => ({ Sparkle: () => <span /> }));
vi.mock("@/components/volta/ui", () => ({ PageHead: () => <div /> }));
vi.mock("@/lib/seo", () => ({ pageSeo: () => ({ meta: [], links: [] }) }));

import { Route } from "@/routes/_volta.foco";
const Foco = (Route as unknown as { component: ComponentType }).component;

const attempt = {
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  user_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  selected_duration_seconds: 900,
  status: "running",
  started_at: "2026-01-01T00:00:00Z",
  running_since: "2026-01-01T00:00:00Z",
  accumulated_seconds: 0,
  completed_at: null,
  expires_at: "2026-01-01T03:00:00Z",
  revision: 0,
};
const event = {
  attempt_id: attempt.id,
  eligible_minutes: 0,
  competitive_xp: 0,
  competitive_date: "2026-01-01",
};

describe("validated focus timer integration with synthetic auth", () => {
  beforeEach(() => {
    mock.mode = "user";
    mock.manage.mockReset();
    mock.remaining.mockReset().mockReturnValue(900);
    mock.addSession.mockReset().mockResolvedValue(undefined);
    mock.completeMission.mockReset().mockResolvedValue(false);
  });
  afterEach(() => cleanup());

  it("starts, pauses, resumes and completes through the RPC while keeping legacy XP separate", async () => {
    mock.manage.mockImplementation(async (action: string) => {
      if (action === "get") return { attempt: null, event: null };
      if (action === "start") return { attempt, event: null, created: true };
      if (action === "pause")
        return { attempt: { ...attempt, status: "paused", revision: 1 }, event: null };
      if (action === "resume") return { attempt: { ...attempt, revision: 2 }, event: null };
      return { attempt: { ...attempt, status: "completed", revision: 3 }, event };
    });
    render(<Foco />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Iniciar foco/i })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Iniciar foco/i }));
    await waitFor(() =>
      expect(screen.getByText("Sessão iniciada no servidor.")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Pausar/i }));
    await waitFor(() =>
      expect(screen.getByText("Sessão pausada no servidor.")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Continuar/i }));
    await waitFor(() =>
      expect(screen.getByText("Sessão retomada no servidor.")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Concluir sessão/i }));
    await waitFor(() => expect(mock.addSession).toHaveBeenCalledWith(15));
    expect(screen.getByText(/0 XP competitivo confirmados/)).toBeInTheDocument();
  });

  it("keeps the guest timer local without any RPC", async () => {
    mock.mode = "guest";
    render(<Foco />);
    expect(screen.getByText(/Modo visitante/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Iniciar foco/i }));
    fireEvent.click(screen.getByRole("button", { name: /Pausar/i }));
    expect(screen.getByRole("button", { name: /Continuar/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Concluir sessão/i }));
    await waitFor(() => expect(mock.addSession).toHaveBeenCalledWith(15));
    expect(mock.manage).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus in the completion dialog and restores it on Escape", async () => {
    mock.mode = "guest";
    render(<Foco />);
    const complete = screen.getByRole("button", { name: /Concluir sessão/i });
    complete.focus();
    fireEvent.click(complete);
    const dialog = await screen.findByRole("dialog", { name: /Você voltou para você/i });
    const home = screen.getByRole("link", { name: /Voltar para Hoje/i });
    const again = screen.getByRole("button", { name: /Fazer outra sessão/i });
    await waitFor(() => expect(home).toHaveFocus());
    again.focus();
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(home).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(again).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(complete).toHaveFocus());
  });

  it("does not automatically duplicate legacy XP when a recovered attempt finishes", async () => {
    mock.remaining.mockReturnValue(0);
    mock.manage.mockImplementation(async (action: string) =>
      action === "get"
        ? { attempt, event: null }
        : { attempt: { ...attempt, status: "completed" }, event },
    );
    render(<Foco />);
    await waitFor(
      () =>
        expect(mock.manage).toHaveBeenCalledWith("complete", {
          attemptId: attempt.id,
          revision: 0,
        }),
      { timeout: 2000 },
    );
    expect(mock.addSession).not.toHaveBeenCalled();
    expect(screen.getByText(/0 XP competitivo confirmados/)).toBeInTheDocument();
  });

  it("does not automatically duplicate legacy XP when start reuses another tab's attempt", async () => {
    mock.remaining.mockReturnValue(0);
    mock.manage.mockImplementation(async (action: string) => {
      if (action === "get") return { attempt: null, event: null };
      if (action === "start") return { attempt, event: null, created: false };
      return { attempt: { ...attempt, status: "completed" }, event };
    });
    render(<Foco />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Iniciar foco/i })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Iniciar foco/i }));
    await waitFor(
      () =>
        expect(mock.manage).toHaveBeenCalledWith("complete", {
          attemptId: attempt.id,
          revision: 0,
        }),
      { timeout: 2000 },
    );
    expect(mock.addSession).not.toHaveBeenCalled();
  });

  it("stops a stale local countdown after the server reports completion", async () => {
    mock.manage.mockImplementation(async (action: string) => {
      if (action === "get")
        return mock.manage.mock.calls.filter((call) => call[0] === "get").length === 1
          ? { attempt: null, event: null }
          : { attempt: { ...attempt, status: "completed" }, event };
      if (action === "start") return { attempt, event: null, created: true };
      return { attempt: { ...attempt, status: "completed" }, event };
    });
    render(<Foco />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Iniciar foco/i })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Iniciar foco/i }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Pausar/i })).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Sincronizar sessão/i }));
    await waitFor(() =>
      expect(screen.getByText(/0 XP competitivo confirmados/)).toBeInTheDocument(),
    );
    expect(screen.queryByRole("button", { name: /Pausar/i })).not.toBeInTheDocument();
  });

  it("does not claim competitive XP after a lost start response and cancels the uncertain attempt", async () => {
    mock.manage.mockImplementation(async (action: string) => {
      if (action === "get")
        return mock.manage.mock.calls.filter((call) => call[0] === "get").length === 1
          ? { attempt: null, event: null }
          : { attempt, event: null };
      if (action === "start") throw new Error("network interrupted");
      if (action === "cancel") return { attempt: { ...attempt, status: "cancelled" }, event: null };
      throw new Error(`Unexpected ${action}`);
    });
    render(<Foco />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Iniciar foco/i })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Iniciar foco/i }));
    await waitFor(() => expect(screen.getByText(/sem pontuação competitiva/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Sincronizar sessão/i }));
    await waitFor(() =>
      expect(mock.manage).toHaveBeenCalledWith("cancel", { attemptId: attempt.id, revision: 0 }),
    );
    expect(screen.getByText(/O timer local continua sem XP competitivo/)).toBeInTheDocument();
  });

  it("accepts a completion from another tab while this tab tries to pause", async () => {
    mock.manage.mockImplementation(async (action: string) => {
      if (action === "get") return { attempt: null, event: null };
      if (action === "start") return { attempt, event: null, created: true };
      if (action === "pause") return { attempt: { ...attempt, status: "completed" }, event };
      throw new Error(`Unexpected ${action}`);
    });
    render(<Foco />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Iniciar foco/i })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Iniciar foco/i }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Pausar/i })).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Pausar/i }));
    await waitFor(() =>
      expect(screen.getByText(/já confirmados em outra aba/)).toBeInTheDocument(),
    );
    expect(screen.queryByRole("button", { name: /Pausar/i })).not.toBeInTheDocument();
    expect(mock.addSession).not.toHaveBeenCalled();
  });
});
