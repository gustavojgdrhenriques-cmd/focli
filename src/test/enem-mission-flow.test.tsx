import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeProvider, type PracticeRemote } from "@/components/enem/PracticeContext";
import { Mission } from "@/components/enem/Quiz";
import { Today } from "@/components/enem/StudyPages";
import { readAttempts, writeAttempts, type Attempt } from "@/lib/enem/attempts";
import type { Question } from "@/lib/enem/catalog";
import { DAILY_MISSION, QUESTIONS } from "@/lib/enem/catalog.server";
import { TestQuery } from "@/test/query-client";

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
    <TestQuery>
      <PracticeProvider owner={owner} hasPlus={remote?.hasPlus ?? false} remote={remote ?? null}>
        {children}
      </PracticeProvider>
    </TestQuery>
  );
}

function AccountMission() {
  const [attempts, setAttempts] = useState(() => readAttempts(window.localStorage, owner));
  return practice(
    <Mission />,
    account({
      attempts,
      record: async (attempt) => {
        const full = QUESTIONS.find((q) => q.id === attempt.questionId)!;
        const saved = { ...attempt, correct: attempt.selected === full.answer };
        const next = [...attempts, saved];
        writeAttempts(window.localStorage, owner, next);
        setAttempts(next);
        return { answerIndex: full.answer, explanation: null, correct: saved.correct };
      },
    }),
  );
}

describe("continuidade da missão diária", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(now));
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("Hoje distingue missão nova, iniciada e concluída pelas respostas confirmadas", async () => {
    const remote = account();
    const { rerender } = render(practice(<Today />, remote));
    const progress = () => screen.getByRole("progressbar", { name: "Progresso da missão diária" });

    expect(
      await screen.findByRole("progressbar", { name: "Progresso da missão diária" }),
    ).toHaveAttribute("value", "0");
    expect(screen.getByText("0 de 5 questões respondidas na missão")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Começar missão/ })).toHaveAttribute(
      "href",
      "/questoes?sessao=missao",
    );
    expect(
      screen.getByRole("heading", { name: /Missão de hoje: 5 questões do ENEM/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("5 questões grátis por dia")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir caderno" })).toHaveAttribute(
      "href",
      "/caderno-de-erros",
    );
    expect(document.body.textContent).not.toMatch(/Premium/);
    expect(document.body.textContent).not.toMatch(/professores/i);
    expect(document.body.textContent).not.toMatch(/simulados/i);

    rerender(practice(<Today />, { ...remote, attempts: [answered(first), answered(third)] }));
    expect(progress()).toHaveAttribute("value", "2");
    expect(screen.getByText("2 de 5 questões respondidas na missão")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Continuar missão/ })).toBeInTheDocument();

    rerender(practice(<Today />, { ...remote, attempts: DAILY_MISSION.map(answered) }));
    expect(progress()).toHaveAttribute("value", "5");
    expect(screen.getByRole("link", { name: "Ver resumo da missão" })).toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("aguarda o histórico da conta antes de retomar a primeira questão ainda não respondida", async () => {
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
    expect(await screen.findByRole("heading", { name: second.title })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: first.title })).not.toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("também retoma o visitante após sair e reabrir sem criar outra tentativa", async () => {
    const previous = [answered(first), answered(third)];
    writeAttempts(window.localStorage, owner, previous);
    const opened = render(practice(<Mission />));

    expect(await screen.findByRole("heading", { name: second.title })).toBeInTheDocument();
    opened.unmount();
    render(practice(<Mission />));

    expect(await screen.findByRole("heading", { name: second.title })).toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner)).toEqual(previous);
  });

  it("mantém o feedback da última resposta até Continuar e reabre o resumo sem duplicar respostas", async () => {
    writeAttempts(window.localStorage, owner, DAILY_MISSION.slice(0, 4).map(answered));
    const opened = render(<AccountMission />);

    expect(await screen.findByRole("heading", { name: last.title })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("radio")[last.answer]!);
    fireEvent.click(screen.getByRole("button", { name: /Verificar resposta/ }));

    expect(await screen.findByText("Você acertou!")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Missão de hoje concluída" }),
    ).not.toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner)).toHaveLength(5);

    fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    expect(screen.getByRole("heading", { name: "Missão de hoje concluída" })).toBeInTheDocument();
    expect(document.body).toHaveTextContent("5 de 5 questões da missão respondidas hoje");
    expect(document.body).toHaveTextContent("5 acertos");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();

    opened.unmount();
    render(<AccountMission />);
    expect(
      await screen.findByRole("heading", { name: "Missão de hoje concluída" }),
    ).toBeInTheDocument();
    expect(readAttempts(window.localStorage, owner)).toHaveLength(5);
  });

  it("abre o resumo já concluído do Plus sem oferecer outra resposta nem registrar tentativas", async () => {
    const remote = account({ hasPlus: true, attempts: DAILY_MISSION.map(answered) });
    render(practice(<Mission />, remote));

    expect(
      await screen.findByRole("heading", { name: "Missão de hoje concluída" }),
    ).toBeInTheDocument();
    expect(document.body).toHaveTextContent("5 de 5 questões da missão respondidas hoje");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Verificar resposta/ })).not.toBeInTheDocument();
    expect(remote.record).not.toHaveBeenCalled();
  });

  it("distingue cota gasta fora da missão de missão concluída", async () => {
    const missionIds = new Set(DAILY_MISSION.map((question) => question.id));
    const outside = QUESTIONS.filter((question) => !missionIds.has(question.id)).slice(0, 5);
    const remote = account({ attempts: outside.map(answered) });
    const { rerender } = render(practice(<Today />, remote));

    expect(await screen.findByRole("link", { name: "Ver prática de hoje" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progresso da missão diária" })).toHaveAttribute(
      "value",
      "0",
    );

    rerender(practice(<Mission />, remote));
    expect(
      await screen.findByRole("heading", { name: "Você completou as 5 questões grátis de hoje." }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Missão de hoje concluída" }),
    ).not.toBeInTheDocument();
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
    fireEvent.click((await screen.findAllByRole("radio"))[first.answer]!);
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

  it("repassa origem no parametro next dos links de login e cadastro para visitante", async () => {
    render(practice(<Mission origem="ig_bio" />));
    expect(await screen.findByRole("link", { name: "Criar conta gratuita" })).toHaveAttribute(
      "href",
      "/cadastro?next=%2Fquestoes%3Fsessao%3Dmissao%26origem%3Dig_bio",
    );
    expect(screen.getByRole("link", { name: "Já tenho conta" })).toHaveAttribute(
      "href",
      "/entrar?next=%2Fquestoes%3Fsessao%3Dmissao%26origem%3Dig_bio",
    );

    cleanup();
    render(practice(<Mission />));
    expect(await screen.findByRole("link", { name: "Criar conta gratuita" })).toHaveAttribute(
      "href",
      "/cadastro?next=%2Fquestoes%3Fsessao%3Dmissao",
    );
    expect(screen.getByRole("link", { name: "Já tenho conta" })).toHaveAttribute(
      "href",
      "/entrar?next=%2Fquestoes%3Fsessao%3Dmissao",
    );
  });
});
