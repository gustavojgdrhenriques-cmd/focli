import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePractice } from "@/components/enem/PracticeContext";

const harness = vi.hoisted(() => ({
  mode: "guest" as "none" | "guest" | "user" | "loading",
  pathname: "/hoje",
  search: {} as { sessao?: string },
  dataError: null as string | null,
  outlet: null as ComponentType | null,
  navigate: vi.fn(),
  startGuest: vi.fn(),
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
  useLocation: () => ({ pathname: harness.pathname, search: harness.search }),
  useNavigate: () => harness.navigate,
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: harness.mode,
    state: { profile: { display_name: "Ana" } },
    signOut: vi.fn(),
    isPremium: false,
    dataError: harness.dataError,
    refreshData: vi.fn(),
    startGuest: harness.startGuest,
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
    harness.search = {};
    harness.dataError = null;
    harness.outlet = null;
    harness.navigate.mockReset();
    harness.startGuest.mockReset();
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
    expect(screen.getAllByRole("link", { name: "Plano de estudos" }).length).toBeGreaterThan(0);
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

  it("abre a missão direta sem login como visitante e não redireciona", () => {
    harness.mode = "none";
    harness.pathname = "/questoes";
    harness.search = { sessao: "missao" };
    harness.outlet = () => <h1>Primeira questão</h1>;
    harness.startGuest.mockImplementation(() => {
      harness.mode = "guest";
    });

    const view = render(<AppShell />);

    expect(harness.startGuest).toHaveBeenCalledExactlyOnceWith({ origin: "link_direto" });
    expect(harness.navigate).not.toHaveBeenCalled();
    view.rerender(<AppShell />);
    expect(screen.getByRole("heading", { name: "Primeira questão" })).toBeInTheDocument();
    expect(harness.navigate).not.toHaveBeenCalled();
    expect(harness.startGuest).toHaveBeenCalledOnce();
  });

  it("mantém a conta logada na missão direta", () => {
    harness.mode = "user";
    harness.pathname = "/questoes";
    harness.search = { sessao: "missao" };
    render(<AppShell />);
    expect(harness.startGuest).not.toHaveBeenCalled();
    expect(harness.navigate).not.toHaveBeenCalled();
  });

  it("redireciona /hoje sem login para entrar", () => {
    harness.mode = "none";
    harness.pathname = "/hoje";
    render(<AppShell />);
    expect(harness.navigate).toHaveBeenCalledExactlyOnceWith({ to: "/entrar" });
    expect(harness.startGuest).not.toHaveBeenCalled();
  });

  it("redireciona /questoes sem a sessão de missão para entrar", () => {
    harness.mode = "none";
    harness.pathname = "/questoes";
    harness.search = { sessao: "revisao" };
    render(<AppShell />);
    expect(harness.navigate).toHaveBeenCalledExactlyOnceWith({ to: "/entrar" });
    expect(harness.startGuest).not.toHaveBeenCalled();
  });
});
