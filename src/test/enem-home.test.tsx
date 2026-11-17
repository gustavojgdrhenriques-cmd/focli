import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({
  mode: "none" as "none" | "loading" | "guest" | "user",
  startGuest: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/lib/volta-store", () => ({ useVolta: () => harness }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => harness.navigate,
  Link: ({
    children,
    to,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode; to: string }) => (
    <a href={to} {...props}>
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
    "keeps acquisition content public and respects the %s session when starting the game",
    (mode) => {
      harness.mode = mode;
      render(<EnemLanding />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Estude para o ENEM");
      const play = screen.getByRole("button", { name: "Jogar desafio diário" });
      if (mode === "loading") {
        expect(play).toBeDisabled();
        fireEvent.click(play);
        expect(harness.navigate).not.toHaveBeenCalled();
        expect(harness.startGuest).not.toHaveBeenCalled();
        return;
      }
      expect(play).toBeEnabled();
      fireEvent.click(play);
      expect(harness.navigate).toHaveBeenCalledExactlyOnceWith({
        to: "/questoes",
        search: { sessao: "missao" },
      });
      expect(harness.startGuest).toHaveBeenCalledTimes(mode === "none" ? 1 : 0);
    },
  );
});
