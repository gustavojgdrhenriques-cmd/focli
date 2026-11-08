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
    "keeps acquisition content public and respects the %s session when exploring",
    (mode) => {
      harness.mode = mode;
      render(<EnemLanding />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Seu próximo acerto");
      const explore = screen.getByRole("button", { name: "Explorar questões" });
      if (mode === "loading") {
        expect(explore).toBeDisabled();
        fireEvent.click(explore);
        expect(harness.navigate).not.toHaveBeenCalled();
        expect(harness.startGuest).not.toHaveBeenCalled();
        return;
      }
      expect(explore).toBeEnabled();
      fireEvent.click(explore);
      expect(harness.navigate).toHaveBeenCalledExactlyOnceWith({ to: "/questoes" });
      expect(harness.startGuest).toHaveBeenCalledTimes(mode === "none" ? 1 : 0);
    },
  );
});
