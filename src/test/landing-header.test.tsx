import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({ mode: "none" as "none" | "guest" | "user" | "loading" }));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({ mode: harness.mode }),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
  Link: ({ children, to, className }: { children: ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/volta/Logo", () => ({
  Logo: () => <span>Focli</span>,
}));

import { LandingHeader } from "@/components/volta/LandingHeader";

describe("LandingHeader", () => {
  beforeEach(() => {
    harness.mode = "none";
  });
  afterEach(cleanup);

  it("abre o menu mobile com as âncoras da landing e fecha com Escape", () => {
    render(<LandingHeader />);

    expect(screen.getAllByRole("navigation", { name: "Seções da página" })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    expect(screen.getByRole("button", { name: "Fechar menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const menus = screen.getAllByRole("navigation", { name: "Seções da página" });
    expect(menus).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Como funciona" })[0]).toHaveAttribute(
      "href",
      "#como-funciona",
    );
    expect(screen.getAllByRole("link", { name: "Seu companheiro" })[0]).toHaveAttribute(
      "href",
      "#companheiro",
    );
    expect(screen.getAllByRole("link", { name: "Planos" })[0]).toHaveAttribute("href", "#planos");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Abrir menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getAllByRole("navigation", { name: "Seções da página" })).toHaveLength(1);
  });

  it("oferece um rótulo curto do CTA principal no markup", () => {
    render(<LandingHeader />);
    expect(screen.getByText("Começar")).toBeInTheDocument();
    expect(screen.getByText("Começar gratuitamente")).toBeInTheDocument();
  });

  it("garante altura mínima de toque no CTA compacto", () => {
    render(<LandingHeader />);
    const cta = screen.getByRole("link", { name: /Começar/ });
    expect(cta.className).toMatch(/min-h-11/);
  });
});
