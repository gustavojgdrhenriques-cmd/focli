import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({
  startGuest: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: "none",
    startGuest: harness.startGuest,
    signOut: vi.fn(),
    state: {
      profile: { display_name: "Ana", mascot_name: "Mascote", mascot_color: "lavanda" },
      sessions: [],
      missions: [],
      journeys: {},
    },
    xp: 40,
    questionXp: 0,
    todayMissions: new Set<string>(),
    completeMission: vi.fn(),
    isPremium: false,
    weeklyPlans: [],
    savePlan: vi.fn(),
    premiumError: null,
    dataError: null,
  }),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    ...options,
    useSearch: () => ({}),
  }),
  useNavigate: () => harness.navigate,
  Link: ({ children, to, ...rest }: { children: ReactNode; to?: string }) => (
    <a href={to ?? "#"} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/volta/AuthLayout", () => ({
  AuthLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Divider: ({ label }: { label: string }) => <p>{label}</p>,
  SocialButtons: () => <div>Google</div>,
}));

vi.mock("@/components/volta/WeeklyPlanning", () => ({
  WeeklyPlanning: () => null,
}));

vi.mock("@/components/volta/AdvancedStatistics", () => ({
  AdvancedStatistics: () => null,
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

import { Route as RotinaRoute } from "@/routes/_volta.rotina";
import { Route as ProgressoRoute } from "@/routes/_volta.progresso";
import { Route as EntrarRoute } from "@/routes/entrar";

const Rotina = (RotinaRoute as unknown as { component: ComponentType }).component;
const Progresso = (ProgressoRoute as unknown as { component: ComponentType }).component;
const Entrar = (EntrarRoute as unknown as { component: ComponentType }).component;

describe("Phase 1 post-deploy polish", () => {
  beforeEach(() => {
    harness.startGuest.mockReset();
    harness.navigate.mockReset();
  });
  afterEach(cleanup);

  it("hides the Broto stage label and uses history wording on /rotina", () => {
    render(<Rotina />);
    expect(screen.queryByText("Broto")).not.toBeInTheDocument();
    expect(screen.getByText("min registrados (histórico)")).toBeInTheDocument();
    expect(screen.queryByText("min de foco")).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link", { name: /Responder uma questão/ })
        .find(
          (link) => link.className.includes("enem-button") && !link.className.includes("secondary"),
        ),
    ).toHaveClass("enem-button");
  });

  it("uses recorded-history wording on /progresso", () => {
    render(<Progresso />);
    expect(screen.getByText("minutos registrados (histórico)")).toBeInTheDocument();
    expect(screen.getByText("sessões registradas")).toBeInTheDocument();
    expect(
      screen.getByText("Responda questões ou registre uma missão para acompanhar seu avanço."),
    ).toBeInTheDocument();
    expect(screen.getByText("Dias com sessão registrada")).toBeInTheDocument();
    expect(screen.queryByText("minutos de foco")).not.toBeInTheDocument();
    expect(screen.queryByText("sessões de foco")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Sua próxima sessão vai dar vida a este gráfico."),
    ).not.toBeInTheDocument();
    const head = (
      ProgressoRoute as unknown as {
        head: () => { meta: { name?: string; content?: string }[] };
      }
    ).head();
    expect(head.meta.find((item) => item.name === "description")?.content).toContain(
      "minutos registrados (histórico)",
    );
  });

  it("starts a guest session from /entrar and goes to /hoje", () => {
    render(<Entrar />);
    fireEvent.click(screen.getByRole("button", { name: /Explorar como visitante/ }));
    expect(harness.startGuest).toHaveBeenCalledExactlyOnceWith({ origin: "/entrar" });
    expect(harness.navigate).toHaveBeenCalledExactlyOnceWith({ to: "/hoje" });
  });
});
