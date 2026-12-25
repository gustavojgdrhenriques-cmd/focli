import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { trackEvent } from "@/lib/analytics";
import { StudyPlanPage } from "@/routes/plano-de-estudos-enem";

vi.mock("@tanstack/react-router", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    Link: ({
      children,
      to,
      className,
      onClick,
      ...rest
    }: {
      children: ReactNode;
      to: string;
      className?: string;
      onClick?: () => void;
    }) => (
      <a
        href={to}
        className={className}
        onClick={(event) => {
          event.preventDefault();
          onClick?.();
        }}
        {...rest}
      >
        {children}
      </a>
    ),
    useLocation: () => ({ pathname: "/plano-de-estudos-enem", search: {} }),
    useNavigate: () => vi.fn(),
  };
});
vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: "guest",
    state: { profile: { display_name: "Visitante" } },
    signOut: vi.fn(),
  }),
}));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.mocked(trackEvent).mockClear();
});

describe("study plan page", () => {
  it("shows the free and Plus volumes without the word Premium", () => {
    render(<StudyPlanPage />);
    expect(screen.queryByRole("checkbox", { name: "Redação" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Matemática" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Linguagens" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Ciências Humanas" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Ciências da Natureza" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Medicina em destaque/ }));
    fireEvent.change(screen.getByLabelText("Data da prova"), { target: { value: "2027-06-30" } });
    fireEvent.click(screen.getByRole("button", { name: "Gerar plano" }));

    expect(screen.getByText(/Sisu 2026, ampla concorrência, mediana/)).toBeInTheDocument();
    expect(screen.getAllByText(/fonte: INEP, Enem 2024/).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Gratuito" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Plus" })).toBeInTheDocument();
    expect(screen.getByText(/Caderno de Erros: só no Plus/)).toBeInTheDocument();
    expect(screen.getAllByText(/3\.100\+ questões/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/Premium/);

    fireEvent.click(screen.getAllByRole("link", { name: /Praticar Matemática/ })[0]!);
    expect(trackEvent).toHaveBeenCalledWith(
      "plano_dia_praticar_clicado",
      expect.objectContaining({ area: "Matemática", user_type: "guest" }),
    );
    fireEvent.click(screen.getByRole("link", { name: "Conhecer o Plus" }));
    expect(trackEvent).toHaveBeenCalledWith(
      "plano_plus_clicado",
      expect.objectContaining({ origem: "plano_estudos", user_type: "guest" }),
    );
    expect(trackEvent).toHaveBeenCalledWith(
      "plano_gerado",
      expect.objectContaining({ curso: "medicina" }),
    );
    expect(trackEvent).toHaveBeenCalledWith("plano_salvo", {
      user_type: "guest",
      destino: "navegador",
    });
    expect(JSON.parse(localStorage.getItem("focli-plano-estudos") ?? "{}").version).toBe(1);
  });
});
