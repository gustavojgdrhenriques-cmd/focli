import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePractice } from "@/components/enem/PracticeContext";

const harness = vi.hoisted(() => ({
  mode: "guest" as "none" | "guest" | "user" | "loading",
  pathname: "/hoje",
  dataError: null as string | null,
  outlet: null as ComponentType | null,
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => options,
  Link: ({
    children,
    to,
    className,
    activeProps,
    ...rest
  }: {
    children: ReactNode;
    to: string;
    className?: string;
    activeProps?: Record<string, unknown>;
  }) => (
    <a href={to} className={className} {...activeProps} {...rest}>
      {children}
    </a>
  ),
  Outlet: () => {
    const Component = harness.outlet;
    return Component ? <Component /> : <div>conteúdo</div>;
  },
  useLocation: () => ({ pathname: harness.pathname }),
  useNavigate: () => vi.fn(),
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: harness.mode,
    state: { profile: { display_name: "Ana" } },
    signOut: vi.fn(),
    isPremium: false,
    dataError: harness.dataError,
    refreshData: vi.fn(),
  }),
}));

vi.mock("@/components/volta/Logo", () => ({
  Logo: () => <span>Focli</span>,
  Sparkle: () => <span />,
}));

import { Route } from "@/routes/_volta";

const AppShell = (Route as unknown as { component: ComponentType }).component;

function PracticeConsumer() {
  const { source } = usePractice();
  return <p>Prática de {source}</p>;
}

describe("AppShell", () => {
  beforeEach(() => {
    harness.mode = "guest";
    harness.pathname = "/hoje";
    harness.dataError = null;
    harness.outlet = null;
  });
  afterEach(cleanup);

  it("mostra carregamento visível enquanto a sessão privada ainda não está pronta", () => {
    harness.mode = "loading";
    render(<AppShell />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando...");
  });

  it("marca a navegação atual e encurta o convite de visitante no mobile", () => {
    render(<AppShell />);
    expect(
      screen.getAllByRole("navigation", { name: "Navegação principal" }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Hoje" })[0]).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByText("Salvar progresso")).toBeInTheDocument();
    expect(screen.getByText("Modo visitante · salvar progresso")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Meu mascote" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Arena" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Jornadas" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Rotina de foco" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Progresso de foco" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Questões" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Caderno de Erros" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Timer de Foco" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Upgrade / Plus" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Mais/i })).toBeInTheDocument();
  });

  it("mantém o contexto de prática quando a URL muda antes do Outlet", () => {
    harness.pathname = "/questoes";
    harness.outlet = PracticeConsumer;
    const { rerender } = render(<AppShell />);
    expect(screen.getByText("Prática de browser")).toBeInTheDocument();

    // The router can update the location while the departing child is still presented.
    harness.pathname = "/";
    rerender(<AppShell />);

    expect(screen.getByText("Prática de browser")).toBeInTheDocument();
  });
});
