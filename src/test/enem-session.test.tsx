import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { SelfHostedApp } from "@/components/enem/SelfHostedApp";
import { usePractice } from "@/components/enem/PracticeContext";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/enem/remote", async (original) => ({
  ...(await original<typeof import("@/lib/enem/remote")>()),
  enemRequest: api,
}));
vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ pathname: "/hoje", searchStr: "" }),
  useNavigate: () => vi.fn(),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
vi.mock("@/components/enem/StudyPages", () => ({
  Bank: () => null,
  Notebook: () => null,
  Today: () => {
    const practice = usePractice();
    return (
      <>
        <p>{practice.attempts.length} respostas</p>
        <button
          onClick={() =>
            void practice.record(
              {
                questionId: "2024-regular-d2-cd7-140",
                selected: 0,
                correct: false,
                at: "2026-11-07T12:00:00Z",
              },
              "11111111-1111-4111-8111-111111111111",
            )
          }
        >
          Salvar
        </button>
      </>
    );
  },
}));
afterEach(() => {
  cleanup();
  api.mockReset();
});
const empty = { id: "22222222-2222-4222-8222-222222222222", hasPlus: true, attempts: [] };
const saved = {
  requestId: "11111111-1111-4111-8111-111111111111",
  questionId: "2024-regular-d2-cd7-140",
  selected: 0,
  correct: false,
  at: "2026-11-07T12:00:00Z",
  answer: 1,
  explanation: [],
};
it("descarta um snapshot iniciado antes da gravação", async () => {
  let resolveStale!: (value: unknown) => void;
  api
    .mockResolvedValueOnce(empty)
    .mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolveStale = done;
        }),
    )
    .mockResolvedValueOnce(saved);
  render(<SelfHostedApp />);
  await screen.findByText("0 respostas");
  fireEvent(window, new Event("focus"));
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
  await screen.findByText("1 respostas");
  await act(async () => {
    resolveStale(empty);
  });
  expect(screen.getByText("1 respostas")).toBeInTheDocument();
});
it("o foco durante a saída não restaura a conta encerrada", async () => {
  let resolveLogout!: (value: unknown) => void;
  api.mockResolvedValueOnce(empty).mockImplementationOnce(
    () =>
      new Promise((done) => {
        resolveLogout = done;
      }),
  );
  render(<SelfHostedApp />);
  await screen.findByText("0 respostas");
  fireEvent.click(screen.getByRole("button", { name: "Sair" }));
  fireEvent(window, new Event("focus"));
  await act(async () => {
    resolveLogout({ ok: true });
  });
  expect(
    await screen.findByRole("heading", { name: "Entre para continuar seu ENEM" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("0 respostas")).not.toBeInTheDocument();
  expect(api.mock.calls.filter(([path]) => path === "/state")).toHaveLength(1);
});
