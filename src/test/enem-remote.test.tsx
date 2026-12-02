import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { PracticeContext } from "@/components/enem/context";
import { Quiz } from "@/components/enem/Quiz";
import { DAILY_MISSION } from "@/lib/enem/catalog";
import type { Correction } from "@/lib/enem/remote";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
afterEach(cleanup);
const question = DAILY_MISSION[0]!;
const correction: Correction = {
  requestId: "11111111-1111-4111-8111-111111111111",
  questionId: question.id,
  selected: 0,
  correct: false,
  at: "2026-11-07T12:00:00Z",
  answer: question.answer,
  explanation: [...question.explanation],
};
it("aguarda o servidor e só revela a correção depois de salvar", async () => {
  let resolve!: (value: Correction) => void;
  const record = vi.fn(
    () =>
      new Promise<Correction>((done) => {
        resolve = done;
      }),
  );
  render(
    <PracticeContext.Provider value={{ ready: true, hasPlus: true, attempts: [], record }}>
      <Quiz question={question} />
    </PracticeContext.Provider>,
  );
  fireEvent.click(screen.getAllByRole("radio")[0]!);
  fireEvent.click(screen.getByRole("button", { name: /verificar resposta/i }));
  expect(screen.getByRole("button", { name: /salvando resposta/i })).toBeDisabled();
  expect(screen.queryByRole("region", { name: /explicação da questão/i })).not.toBeInTheDocument();
  resolve(correction);
  expect(await screen.findByRole("region", { name: /explicação da questão/i })).toBeInTheDocument();
  expect(record).toHaveBeenCalledTimes(1);
});
it("mantém o identificador e a resposta ao tentar salvar após falha de conexão", async () => {
  const record = vi
    .fn()
    .mockRejectedValueOnce(new Error("Conexão interrompida."))
    .mockResolvedValueOnce(correction);
  render(
    <PracticeContext.Provider value={{ ready: true, hasPlus: true, attempts: [], record }}>
      <Quiz question={question} />
    </PracticeContext.Provider>,
  );
  fireEvent.click(screen.getAllByRole("radio")[0]!);
  fireEvent.click(screen.getByRole("button", { name: /verificar resposta/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Conexão interrompida.");
  expect(screen.queryByRole("region", { name: /explicação da questão/i })).not.toBeInTheDocument();
  for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: /tentar salvar novamente/i }));
  await waitFor(() => expect(record).toHaveBeenCalledTimes(2));
  expect(record.mock.calls[1]?.[1]).toBe(record.mock.calls[0]?.[1]);
  expect(record.mock.calls[1]?.[0].selected).toBe(0);
  expect(await screen.findByRole("region", { name: /explicação da questão/i })).toBeInTheDocument();
});
