import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({
  mode: "none" as "none" | "loading" | "guest" | "user",
  startGuest: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    ...harness,
    state: { profile: { display_name: "Ana" } },
    signOut: vi.fn(),
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => harness.navigate,
  useLocation: () => ({ pathname: "/", search: {} }),
  Link: ({
    children,
    to,
    params,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    children: ReactNode;
    to: string;
    params?: { slug?: string };
  }) => (
    <a href={params?.slug ? to.replaceAll("$slug", params.slug) : to} {...props}>
      {children}
    </a>
  ),
}));

import { EnemLanding } from "@/components/enem/EnemLanding";

describe("ENEM homepage identity-safe entry", () => {
  beforeEach(() => {
    harness.startGuest.mockReset();
    harness.navigate.mockReset();
  });
  afterEach(cleanup);

  it.each(["loading", "none", "guest", "user"] as const)(
    "keeps acquisition content public and respects the %s session when exploring",
    (mode) => {
      harness.mode = mode;
      render(<EnemLanding />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        "5 questões do ENEM em ~10 min",
      );
      expect(
        screen.getByText("5 questões grátis por dia com conta gratuita • Funciona no celular e PC"),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Já tenho conta" })).toHaveAttribute(
        "href",
        "/entrar",
      );
      expect(screen.getByRole("link", { name: "Página inicial do Focli" })).toHaveAttribute(
        "href",
        "/",
      );
      expect(screen.queryByRole("link", { name: "Guias" })).not.toBeInTheDocument();
      const start = screen.getByRole("button", { name: "Começar 5 questões grátis" });
      if (mode === "loading") {
        expect(start).toBeDisabled();
        fireEvent.click(start);
        expect(harness.navigate).not.toHaveBeenCalled();
        expect(harness.startGuest).not.toHaveBeenCalled();
        return;
      }
      expect(start).toBeEnabled();
      fireEvent.click(start);
      expect(harness.navigate).toHaveBeenCalledExactlyOnceWith({
        to: "/questoes",
        search: { sessao: "missao" },
      });
      if (mode === "none")
        expect(harness.startGuest).toHaveBeenCalledExactlyOnceWith({ origin: "home" });
      else expect(harness.startGuest).not.toHaveBeenCalled();
    },
  );

  it("mostra a questão oficial de exemplo e o card do Caderno de Erros sem copy falsa", () => {
    harness.mode = "none";
    render(<EnemLanding />);
    expect(screen.getAllByText(/3\.100\+ questões oficiais/).length).toBeGreaterThan(0);
    expect(screen.getByText(/ENEM 2024 • Questão 140/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar resposta" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "Ver prova oficial do Inep" })).toHaveAttribute(
      "href",
      expect.stringContaining("download.inep.gov.br"),
    );
    expect(screen.getByText(/Caderno de Erros automático no Plus/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/R\$ 19,90\/mês, R\$ 49,90 trimestral ou R\$ 149,90 anual/).length,
    ).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/Premium/);
    expect(document.body.textContent).not.toMatch(/simulados/i);
    expect(document.body.textContent).not.toMatch(/Sem anúncios/);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar resposta" }));
    expect(harness.navigate).toHaveBeenCalledExactlyOnceWith({
      to: "/questoes",
      search: { sessao: "missao" },
    });
    expect(harness.startGuest).toHaveBeenCalledExactlyOnceWith({ origin: "home" });
  });
});
