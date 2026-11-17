import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeProvider, type PracticeRemote } from "@/components/enem/PracticeContext";
import { Mission } from "@/components/enem/Quiz";
import { Today } from "@/components/enem/StudyPages";
import { readAttempts, writeAttempts, type Attempt } from "@/lib/enem/attempts";
import { DAILY_MISSION, QUESTIONS, type Question } from "@/lib/enem/catalog";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search,
    className,
  }: {
    children: ReactNode;
    to: string;
    search?: Record<string, string>;
    className?: string;
  }) => (
    <a href={to + (search ? `?${new URLSearchParams(search)}` : "")} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({ state: { profile: {} } }),
}));

const owner = "user:missao-sintetica";
const now = "2026-11-08T12:00:00Z";
const first = DAILY_MISSION[0]!;
const second = DAILY_MISSION[1]!;
const third = DAILY_MISSION[2]!;
const last = DAILY_MISSION[4]!;

function answered(question: Question): Attempt {
  return {
    questionId: question.id,
    selected: question.answer,
    correct: true,
    at: now,
  };
}

function account(overrides: Partial<PracticeRemote> = {}): PracticeRemote {
  return {
    ready: true,
    error: null,
    hasPlus: false,
    attempts: [],
    record: vi.fn<PracticeRemote["record"]>(),
    solution: vi.fn<PracticeRemote["solution"]>(),
    reload: vi.fn(),
    ...overrides,
  };
}

function practice(children: ReactNode, remote?: PracticeRemote) {
  return (
    <PracticeProvider owner={owner} hasPlus={remote?.hasPlus ?? false} remote={remote ?? null}>
      {children}
    </PracticeProvider>
  );
}

describe("continuidade da missão diária", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(now));
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("Hoje distingue missão nova, iniciada e concluída pelas respostas confirmadas", () => {
    const remote = account();
    const { rerender } = render(practice(<Today />, remote));
    const progress = () => screen.getByRole("progressbar", { name: "Progresso da missão diária" });

    expect(progress()).toHaveAttribute("value", "0");
    expect(screen.getByText("0 de 5 questões respondidas na missão")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Jogar desafio diário/ })).toHaveAttribute(
      "href",
      "/questoes?sessao=missao",
    );

    rerender(practice(<Today />, { ...remote, attempts: [answered(first), answered(third)] }));
    expect(progress()).toHaveAttribute("value", "2");
    expect(screen.getByText("2 de 5 questões respondidas na missão")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Continuar rodada/ })).toBeInTheDocument();

    rerender(practice(<Today />, { ...remote, attempts: DAILY_MISSION.map(answered) }));
    expect(progress()).toHaveAttribute("value", "5");
    expect(screen.getByRole("link", { name: "Ver resultado da rodada" })).toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("aguarda o histórico da conta antes de retomar a primeira questão ainda não respondida", () => {
    const remote = account({ ready: false });
    const { rerender } = render(practice(<Mission />, remote));

    expect(screen.getByRole("status")).toHaveTextContent("Carregando sua prática");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();

    rerender(
      practice(<Mission />, {
        ...remote,
        ready: true,
        attempts: [answered(first), answered(third)],
      }),
    );
    expect(screen.getByRole("heading", { name: second.title })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: first.title })).not.toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("também retoma o visitante após sair e reabrir sem criar outra tentativa", () => {
    const previous = [answered(first), answered(third)];
    writeAttempts(window.localStorage, owner, previous);
    const opened = render(practice(<Mission />));

    expect(screen.getByRole("heading", { name: second.title })).toBeInTheDocument();
    opened.unmount();
    render(practice(<Mission />));

    expect(screen.getByRole("heading", { name: second.title })).toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner)).toEqual(previous);
  });

  it("mantém o feedback da última resposta até Continuar e reabre o resumo sem duplicar respostas", () => {
    writeAttempts(window.localStorage, owner, DAILY_MISSION.slice(0, 4).map(answered));
    const opened = render(practice(<Mission />));

    expect(screen.getByRole("heading", { name: last.title })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("radio")[last.answer]!);
    fireEvent.click(screen.getByRole("button", { name: /Verificar resposta/ }));

    expect(screen.getByText("Você acertou! +100 pontos.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Rodada concluída!" })).not.toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner)).toHaveLength(5);

    fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    expect(screen.getByRole("heading", { name: "Rodada concluída!" })).toBeInTheDocument();
    expect(document.body).toHaveTextContent("5 de 5 etapas concluídas");
    expect(document.body).toHaveTextContent("5 de 5 acertos · Melhor sequência de 5");
    expect(screen.getByText("500 pontos")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();

    opened.unmount();
    render(practice(<Mission />));
    expect(screen.getByRole("heading", { name: "Rodada concluída!" })).toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner)).toHaveLength(5);
  });

  it("abre o resumo já concluído do Plus sem oferecer outra resposta nem registrar tentativas", () => {
    const remote = account({ hasPlus: true, attempts: DAILY_MISSION.map(answered) });
    render(practice(<Mission />, remote));

    expect(screen.getByRole("heading", { name: "Rodada concluída!" })).toBeInTheDocument();
    expect(document.body).toHaveTextContent("5 de 5 etapas concluídas");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Verificar resposta/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Jogar próxima rodada/ })).toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("retoma a rodada extra na mesma aba e descarta o registro de outro dia", () => {
    const remote = account({ hasPlus: true, attempts: DAILY_MISSION.map(answered) });
    const missionIds = new Set(DAILY_MISSION.map((question) => question.id));
    const [firstExtra, secondExtra] = QUESTIONS.filter(
      (question) => question.prompt && !missionIds.has(question.id),
    );
    const opened = render(practice(<Mission />, remote));
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: /Jogar próxima rodada/ }));
    scroll.mockRestore();

    expect(screen.getByRole("heading", { name: firstExtra!.title })).toBeInTheDocument();
    opened.unmount();

    const reopened = render(
      practice(<Mission />, { ...remote, attempts: [...remote.attempts, answered(firstExtra!)] }),
    );
    expect(screen.getByRole("heading", { name: secondExtra!.title })).toBeInTheDocument();
    expect(screen.getByText("Rodada extra")).toBeInTheDocument();

    vi.setSystemTime(new Date("2026-11-09T12:00:00Z"));
    reopened.rerender(practice(<Mission />, remote));
    expect(screen.queryByText("Rodada extra")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: first.title })).toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("distingue cota gasta fora da missão de missão concluída", () => {
    const missionIds = new Set(DAILY_MISSION.map((question) => question.id));
    const outside = QUESTIONS.filter((question) => !missionIds.has(question.id)).slice(0, 5);
    const remote = account({ attempts: outside.map(answered) });
    const { rerender } = render(practice(<Today />, remote));

    expect(screen.getByRole("link", { name: "Ver resultado de hoje" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progresso da missão diária" })).toHaveAttribute(
      "value",
      "0",
    );

    rerender(practice(<Mission />, remote));
    expect(screen.getByRole("heading", { name: "Limite de hoje atingido" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Rodada concluída!" })).not.toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("não avança nem aumenta o progresso enquanto o envio está pendente ou falha", async () => {
    let reject: (cause: Error) => void = () => {};
    const record = vi.fn<PracticeRemote["record"]>().mockImplementation(
      () =>
        new Promise((_resolve, no) => {
          reject = no;
        }),
    );
    const remote = account({ record });
    render(practice(<Mission />, remote));
    fireEvent.click(screen.getAllByRole("radio")[first.answer]!);
    fireEvent.click(screen.getByRole("button", { name: /Verificar resposta/ }));

    expect(screen.getByRole("button", { name: "Salvando resposta…" })).toBeDisabled();
    expect(screen.getByRole("progressbar", { name: "Progresso da missão diária" })).toHaveAttribute(
      "value",
      "0",
    );
    expect(screen.queryByRole("button", { name: /Continuar/ })).not.toBeInTheDocument();

    await act(async () => reject(new Error("Falha sintética ao confirmar a resposta.")));

    expect(screen.getByRole("alert")).toHaveTextContent("Falha sintética");
    expect(screen.getByRole("heading", { name: first.title })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progresso da missão diária" })).toHaveAttribute(
      "value",
      "0",
    );
    expect(screen.queryByRole("button", { name: /Continuar/ })).not.toBeInTheDocument();
    expect(record).toHaveBeenCalledTimes(1);
    expect(readAttempts(window.localStorage, owner)).toEqual([]);
  });
});
