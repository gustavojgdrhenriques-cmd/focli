import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  completeMission: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => options,
  Link: ({
    children,
    to,
    search: _search,
    ...rest
  }: {
    children: ReactNode;
    to?: string;
    search?: unknown;
  }) => (
    <a href={to ?? "#"} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    state: {
      profile: { display_name: "Ana", mascot_name: "Volti", mascot_color: "lavanda" },
      sessions: [],
      missions: [],
      journeys: {},
    },
    xp: 40,
    todayMissions: new Set<string>(),
    completeMission: store.completeMission,
    isPremium: false,
    weeklyPlans: [],
    savePlan: vi.fn(),
    premiumError: null,
  }),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

import { toast } from "sonner";
import { Route } from "@/routes/_volta.rotina";

const Hoje = (Route as unknown as { component: ComponentType }).component;
const NOTE = "Li um capítulo.";
const FOCUS_REQUIRED = "Conclua uma sessão de foco hoje antes de registrar sua vitória.";
const QUESTION_REQUIRED = "Responda uma questão hoje antes de registrar sua vitória.";
const SESSION_EXPIRED = "Sua sessão expirou. Entre novamente para registrar sua vitória.";
const OFFLINE = "Sem conexão. Verifique sua internet e tente de novo.";
const GENERIC = "Não foi possível registrar sua vitória agora. Tente novamente em instantes.";
const ALREADY = "Essa vitória já foi registrada hoje.";
const SUCCESS = "Vitória registrada! +15 XP";

function setOnline(online: boolean) {
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    get: () => online,
  });
}

function codedError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

async function submitVictory() {
  fireEvent.click(screen.getByRole("button", { name: "Registrar vitória" }));
  const note = screen.getByPlaceholderText("Hoje eu consegui...");
  fireEvent.change(note, { target: { value: NOTE } });
  const submit = screen.getAllByRole("button", { name: "Registrar vitória" }).at(-1);
  if (!submit) throw new Error("Botão de registrar vitória não encontrado.");
  fireEvent.click(submit);
  return note;
}

describe("rotina victory errors", () => {
  beforeEach(() => {
    store.completeMission.mockReset();
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
    vi.mocked(toast.info).mockClear();
    setOnline(true);
  });

  afterEach(() => {
    cleanup();
    setOnline(true);
  });

  it("asks for a focus session when Postgres 22023 says the verified session is missing", async () => {
    store.completeMission.mockRejectedValue(codedError("22023", "Verified session required today"));
    render(<Hoje />);
    const note = await submitVictory();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(FOCUS_REQUIRED));
    expect(note).toHaveValue(NOTE);
    expect(screen.getByPlaceholderText("Hoje eu consegui...")).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
  });

  it("asks the user to sign in again on 42501", async () => {
    store.completeMission.mockRejectedValue(codedError("42501", "Authentication required"));
    render(<Hoje />);
    const note = await submitVictory();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(SESSION_EXPIRED));
    expect(note).toHaveValue(NOTE);
    expect(toast.error).not.toHaveBeenCalledWith("Authentication required");
  });

  it("asks the user to sign in again when assertIdentity reports a changed session", async () => {
    store.completeMission.mockRejectedValue(
      new Error("Sua sessão mudou. Reabra a página e tente novamente."),
    );
    render(<Hoje />);
    const note = await submitVictory();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(SESSION_EXPIRED));
    expect(note).toHaveValue(NOTE);
    expect(screen.getByPlaceholderText("Hoje eu consegui...")).toBeInTheDocument();
  });

  it("reports offline when the browser is offline", async () => {
    setOnline(false);
    store.completeMission.mockRejectedValue(new Error("Failed to fetch"));
    render(<Hoje />);
    const note = await submitVictory();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(OFFLINE));
    expect(note).toHaveValue(NOTE);
    expect(screen.getByPlaceholderText("Hoje eu consegui...")).toBeInTheDocument();
  });

  it("reports offline on a fetch TypeError without a code", async () => {
    store.completeMission.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<Hoje />);
    const note = await submitVictory();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(OFFLINE));
    expect(note).toHaveValue(NOTE);
    expect(toast.error).not.toHaveBeenCalledWith("Failed to fetch");
  });

  it("shows an info toast when the victory was already registered today", async () => {
    store.completeMission.mockResolvedValue(false);
    render(<Hoje />);
    await submitVictory();
    await waitFor(() => expect(toast.info).toHaveBeenCalledWith(ALREADY));
    expect(screen.queryByPlaceholderText("Hoje eu consegui...")).not.toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("uses a generic message for any other failure and keeps the note", async () => {
    store.completeMission.mockRejectedValue(codedError("22023", "Invalid mission"));
    render(<Hoje />);
    const note = await submitVictory();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(GENERIC));
    expect(note).toHaveValue(NOTE);
    expect(screen.getByPlaceholderText("Hoje eu consegui...")).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalledWith(FOCUS_REQUIRED);
  });

  it("keeps the success path: +15 XP, modal closes, note is cleared", async () => {
    store.completeMission.mockResolvedValue(true);
    render(<Hoje />);
    await submitVictory();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(SUCCESS));
    expect(store.completeMission).toHaveBeenCalledWith("ciclo_questoes");
    expect(screen.queryByPlaceholderText("Hoje eu consegui...")).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Registrar vitória" }));
    expect(screen.getByPlaceholderText("Hoje eu consegui...")).toHaveValue("");
  });

  it("keeps the visitor message when today's question is still missing", async () => {
    store.completeMission.mockRejectedValue(new Error(QUESTION_REQUIRED));
    render(<Hoje />);
    const note = await submitVictory();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(QUESTION_REQUIRED));
    expect(note).toHaveValue(NOTE);
    expect(screen.getByPlaceholderText("Hoje eu consegui...")).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalledWith(GENERIC);
  });
});
