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
        "Pratique questões reais do ENEM e corrija seus erros sem perder tempo.",
      );
      expect(
        screen.getByText("5 questões grátis por dia com conta gratuita • Funciona no celular e PC"),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Já tenho conta" })).toHaveAttribute(
        "href",
        "/entrar",
      );
      const start = screen.getByRole("button", { name: "Resolver 1ª questão grátis" });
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
});
