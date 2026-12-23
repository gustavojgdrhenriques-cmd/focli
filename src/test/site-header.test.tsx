import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({
  mode: "none" as "none" | "guest" | "user" | "loading",
  pathname: "/",
  signOut: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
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
  useLocation: () => ({ pathname: harness.pathname, search: {} }),
  useNavigate: () => harness.navigate,
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: harness.mode,
    state: { profile: { display_name: "Ana" } },
    signOut: harness.signOut,
  }),
}));

import { AppSubNav } from "@/components/site/AppSubNav";
import { SiteHeader } from "@/components/site/SiteHeader";

describe("SiteHeader", () => {
  beforeEach(() => {
    harness.mode = "none";
    harness.pathname = "/";
    harness.signOut.mockReset();
    harness.navigate.mockReset();
  });
  afterEach(cleanup);

  it("mostra a navegação unificada sem links da Fase 2", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Página inicial do Focli" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Hoje" })).toHaveAttribute("href", "/hoje");
    expect(screen.getByRole("link", { name: "Questões" })).toHaveAttribute("href", "/questoes");
    expect(screen.getByRole("link", { name: "Materiais" })).toHaveAttribute("href", "/materiais");
    expect(screen.getByRole("link", { name: "Focli Plus" })).toHaveAttribute("href", "/premium");
    expect(screen.queryByRole("link", { name: "Guias" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /conta/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /simulados/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /comunidade/i })).not.toBeInTheDocument();
  });

  it("marca o item ativo com sublinhado e aria-current", () => {
    harness.pathname = "/materiais/caderno-de-erros-enem";
    render(<SiteHeader />);
    const active = screen.getByRole("link", { name: "Materiais" });
    expect(active).toHaveAttribute("aria-current", "page");
    expect(active.className).toMatch(/underline/);
    expect(active.className).toMatch(/1F4ED8/);
    expect(screen.getByRole("link", { name: "Hoje" })).not.toHaveAttribute("aria-current");
  });

  it("mostra Entrar para visitantes e deslogados", () => {
    const view = render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/entrar");
    harness.mode = "guest";
    view.rerender(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/entrar");
  });

  it("mostra o menu da conta para usuário logado e permite sair", async () => {
    harness.mode = "user";
    harness.signOut.mockResolvedValue(undefined);
    render(<SiteHeader />);
    expect(screen.queryByRole("link", { name: "Entrar" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Menu da conta" }));
    expect(screen.getByText("Ana")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Sair" }));
    expect(harness.signOut).toHaveBeenCalledOnce();
  });

  it("abre o menu mobile e fecha com Escape", () => {
    render(<SiteHeader />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    expect(screen.getByRole("button", { name: "Fechar menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getAllByRole("navigation", { name: "Navegação do site" })).toHaveLength(2);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Abrir menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getAllByRole("navigation", { name: "Navegação do site" })).toHaveLength(1);
  });
});

describe("AppSubNav", () => {
  beforeEach(() => {
    harness.pathname = "/caderno-de-erros";
  });
  afterEach(cleanup);

  it("lista as áreas internas e marca a página atual", () => {
    render(<AppSubNav />);
    expect(screen.getByRole("link", { name: "Hoje" })).toHaveAttribute("href", "/hoje");
    expect(screen.getByRole("link", { name: "Questões" })).toHaveAttribute("href", "/questoes");
    expect(screen.getByRole("link", { name: "Caderno de Erros" })).toHaveAttribute(
      "href",
      "/caderno-de-erros",
    );
    expect(screen.getByRole("link", { name: "Progresso" })).toHaveAttribute(
      "href",
      "/progresso-enem",
    );
    expect(screen.getByRole("link", { name: "Arena" })).toHaveAttribute("href", "/arena");
    expect(screen.getByRole("link", { name: "Plano de Estudos" })).toHaveAttribute(
      "href",
      "/plano-de-estudos-enem",
    );
    expect(screen.getByRole("link", { name: "Jornadas" })).toHaveAttribute("href", "/jornadas");
    expect(screen.getByRole("link", { name: "Mascote" })).toHaveAttribute("href", "/mascote");
    const active = screen.getByRole("link", { name: "Caderno de Erros" });
    expect(active).toHaveAttribute("aria-current", "page");
    expect(active.className).toMatch(/underline/);
    expect(screen.queryByRole("link", { name: /simulados/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /comunidade/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /conta/i })).not.toBeInTheDocument();
  });
});
