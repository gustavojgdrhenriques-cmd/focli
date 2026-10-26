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

import { Route } from "@/routes/_volta.arena";

const ArenaPage = (Route as unknown as { component: ComponentType }).component;

describe("Arena UI", () => {
  beforeEach(() => {
    harness.mode = "user";
    harness.sec = undefined;
    harness.navigate.mockReset();
  });
  afterEach(cleanup);

  it("mostra visão geral com Volti e estados vazios honestos", async () => {
    render(<ArenaPage />);
    expect(screen.getByRole("heading", { name: "A Arena é sua!" })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("volti")).toBeInTheDocument();
      expect(screen.getByText("Aguardando integração")).toBeInTheDocument();
    });
    expect(screen.getByText(/Não exibimos participantes fictícios/i)).toBeInTheDocument();
  });

  it("navega entre seções via search e mantém ações sociais desabilitadas", async () => {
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
    expect(screen.getByRole("button", { name: "Convidar amigo" })).toBeDisabled();
  });

  it("exibe as cinco ligas e o mural de recompensas bloqueadas", async () => {
    harness.sec = "ligas";
    render(<ArenaPage />);
    await waitFor(() => {
      expect(screen.getByText("Bronze")).toBeInTheDocument();
      expect(screen.getByText("Platina")).toBeInTheDocument();
      expect(screen.getByText("Mestre")).toBeInTheDocument();
    });

    cleanup();
    harness.sec = "recompensas";
    render(<ArenaPage />);
    await waitFor(() => {
      expect(screen.getByText("Seu mural de conquistas")).toBeInTheDocument();
      expect(screen.getAllByText(/Bloqueada/i).length).toBeGreaterThan(0);
    });
  });

  it("orienta visitantes a entrar antes de participar", () => {
    harness.mode = "guest";
    render(<ArenaPage />);
    expect(screen.getByText(/modo visitante não participa/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Entrar/i })).toHaveAttribute("href", "/entrar");
  });
});
