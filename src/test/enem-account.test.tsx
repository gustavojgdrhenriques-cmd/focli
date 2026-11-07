import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEnemAccount } from "@/lib/enem-account";

const mock = vi.hoisted(() => ({ read: vi.fn(), submit: vi.fn(), solution: vi.fn() }));
vi.mock("@/lib/enem.functions", () => ({
  enemStudySnapshot: "read",
  enemStudySolution: "solution",
  enemSubmitAttempt: "submit",
}));
vi.mock("@tanstack/react-start", () => ({
  useServerFn: (key: string) =>
    key === "read" ? mock.read : key === "solution" ? mock.solution : mock.submit,
}));

const userId = "22222222-2222-4222-8222-222222222222";
const otherId = "33333333-3333-4333-8333-333333333333";
const requestId = "44444444-4444-4444-8444-444444444444";
const secondId = "55555555-5555-4555-8555-555555555555";
const attempt = {
  questionId: "question-1",
  selected: 1,
  correct: true,
  at: "2030-01-01T00:00:00Z",
};
const correction = {
  id: requestId,
  questionId: "question-1",
  selected: 1,
  correct: false,
  at: "2026-11-07T12:00:00Z",
  answerIndex: 2,
  explanation: null,
  hasPlus: false,
};
const emptySnapshot = { userId, hasPlus: false, attempts: [] };
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function setup() {
  const identity = { epoch: 1, owner: `user:${userId}`, active: true };
  const current = (epoch: number) => identity.active && epoch === identity.epoch;
  const getIdentity = () => identity.owner;
  const hook = renderHook(
    ({ id, epoch }: { id: string | undefined; epoch: number }) =>
      useEnemAccount({ userId: id, epoch, current, getIdentity }),
    { initialProps: { id: userId as string | undefined, epoch: 1 } },
  );
  return { ...hook, identity };
}
beforeEach(() => {
  mock.solution.mockReset();
  mock.read.mockReset().mockResolvedValue({ snapshot: emptySnapshot });
  mock.submit.mockReset().mockResolvedValue({ correction });
});
afterEach(cleanup);

describe("ENEM account store with mocked server transport", () => {
  it("loads only on demand and leaves guest accounts without remote reads or writes", async () => {
    const { result, rerender, identity } = setup();
    expect(mock.read).not.toHaveBeenCalled();
    expect(result.current.ready).toBe(false);
    await act(async () => {
      await result.current.reload();
    });
    expect(result.current.ready).toBe(true);
    expect(mock.read).toHaveBeenCalledExactlyOnceWith({ data: { userId } });
    identity.owner = "guest";
    identity.epoch++;
    rerender({ id: undefined, epoch: identity.epoch });
    expect(result.current.ready).toBe(false);
    expect(result.current.attempts).toEqual([]);
    await act(async () => {
      await result.current.reload();
    });
    await expect(result.current.record(attempt, requestId)).rejects.toThrow("sessão mudou");
    expect(mock.read).toHaveBeenCalledTimes(1);
    expect(mock.submit).not.toHaveBeenCalled();
  });

  it("surfaces a load failure and recovers with a fresh explicit read", async () => {
    mock.read.mockResolvedValueOnce({ error: "Falha de rede. Tente novamente." });
    const { result } = setup();
    await act(async () => {
      await result.current.reload();
    });
    expect(result.current.ready).toBe(false);
    expect(result.current.error).toContain("Falha de rede");
    await act(async () => {
      await result.current.reload();
    });
    expect(result.current.ready).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it("hides the previous account immediately and discards its late response", async () => {
    const old = deferred<{ snapshot: typeof emptySnapshot }>();
    mock.read.mockReturnValueOnce(old.promise);
    const { result, rerender, identity } = setup();
    let loading!: Promise<void>;
    act(() => {
      loading = result.current.reload();
    });
    identity.owner = `user:${otherId}`;
    identity.epoch++;
    rerender({ id: otherId, epoch: identity.epoch });
    expect(result.current.attempts).toEqual([]);
    await act(async () => {
      old.resolve({ snapshot: { ...emptySnapshot, hasPlus: true } });
      await loading;
    });
    expect(result.current.ready).toBe(false);
    expect(result.current.hasPlus).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("invalidates an old write even after the same user signs in again", async () => {
    const old = deferred<{ correction: typeof correction }>();
    mock.submit.mockReturnValueOnce(old.promise);
    const { result, rerender, identity } = setup();
    let saving!: Promise<unknown>;
    act(() => {
      saving = result.current.record(attempt, requestId).catch((error: Error) => error.message);
    });
    identity.owner = "none";
    identity.epoch++;
    rerender({ id: undefined, epoch: identity.epoch });
    identity.owner = `user:${userId}`;
    identity.epoch++;
    rerender({ id: userId, epoch: identity.epoch });
    let outcome: unknown;
    await act(async () => {
      old.resolve({ correction });
      outcome = await saving;
    });
    expect(outcome).toContain("sessão mudou");
    expect(result.current.attempts).toEqual([]);
    expect(result.current.ready).toBe(false);
  });

  it("prevents a read begun before a successful write from erasing that attempt", async () => {
    const old = deferred<{ snapshot: typeof emptySnapshot }>();
    const { result } = setup();
    await act(async () => {
      await result.current.reload();
    });
    mock.read.mockReturnValueOnce(old.promise);
    let loading!: Promise<void>;
    act(() => {
      loading = result.current.reload();
    });
    await act(async () => {
      await result.current.record(attempt, requestId);
    });
    await act(async () => {
      old.resolve({ snapshot: emptySnapshot });
      await loading;
    });
    expect(result.current.attempts).toEqual([
      {
        id: requestId,
        questionId: correction.questionId,
        selected: correction.selected,
        correct: correction.correct,
        at: correction.at,
      },
    ]);
  });

  it("ignores a superseded read so it cannot undo the newest snapshot", async () => {
    const old = deferred<{ snapshot: typeof emptySnapshot }>();
    mock.read
      .mockReturnValueOnce(old.promise)
      .mockResolvedValueOnce({ snapshot: { ...emptySnapshot, hasPlus: true } });
    const { result } = setup();
    let loading!: Promise<void>;
    act(() => {
      loading = result.current.reload();
    });
    await act(async () => {
      await result.current.reload();
    });
    await act(async () => {
      old.resolve({ snapshot: emptySnapshot });
      await loading;
    });
    expect(result.current.hasPlus).toBe(true);
  });

  it("deduplicates successful retries by server ID and retains server grading, time and subscription", async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.reload();
    });
    await act(async () => {
      await result.current.record(attempt, requestId);
      await result.current.record(attempt, requestId);
    });
    expect(result.current.attempts).toHaveLength(1);
    expect(result.current.attempts[0]).toMatchObject({
      id: requestId,
      correct: false,
      at: correction.at,
    });
    expect(mock.submit).toHaveBeenLastCalledWith({
      data: { userId, requestId, questionId: attempt.questionId, selected: attempt.selected },
    });
    mock.submit.mockResolvedValueOnce({
      correction: { ...correction, id: secondId, questionId: "question-2", hasPlus: true },
    });
    await act(async () => {
      await result.current.record({ ...attempt, questionId: "question-2" }, secondId);
    });
    expect(result.current.attempts).toHaveLength(2);
    expect(result.current.hasPlus).toBe(true);
  });

  it("does not fabricate an attempt on failed save and allows the same idempotent retry", async () => {
    mock.submit.mockResolvedValueOnce({ error: "Você atingiu o limite de hoje." });
    const { result } = setup();
    await act(async () => {
      await result.current.reload();
    });
    await expect(result.current.record(attempt, requestId)).rejects.toThrow("limite de hoje");
    expect(result.current.attempts).toEqual([]);
    await act(async () => {
      await result.current.record(attempt, requestId);
    });
    expect(result.current.attempts).toHaveLength(1);
    expect(mock.submit.mock.calls[0]).toEqual(mock.submit.mock.calls[1]);
  });
});

describe("ENEM account solution reader", () => {
  it("uses the authenticated expected account without adding a study attempt", async () => {
    const solution = {
      questionId: attempt.questionId,
      answerIndex: 2,
      explanation: ["Verificada."],
    };
    mock.solution.mockResolvedValueOnce({ solution });
    const { result } = setup();
    let value: unknown;
    await act(async () => {
      value = await result.current.solution(attempt.questionId);
    });
    expect(value).toEqual(solution);
    expect(mock.solution).toHaveBeenCalledExactlyOnceWith({
      data: { userId, questionId: attempt.questionId },
    });
    expect(mock.submit).not.toHaveBeenCalled();
    expect(result.current.attempts).toEqual([]);
  });

  it("propagates Plus refusal without caching or fabricating a solution", async () => {
    mock.solution.mockResolvedValueOnce({ error: "O Plus é necessário para abrir a explicação." });
    const { result } = setup();
    await expect(result.current.solution(attempt.questionId)).rejects.toThrow("Plus");
    expect(result.current.attempts).toEqual([]);
    expect(result.current.hasPlus).toBe(false);
  });

  it("rejects a solution that returns after logout and a new login by the same user", async () => {
    const old = deferred<{
      solution: { questionId: string; answerIndex: number; explanation: string[] };
    }>();
    mock.solution.mockReturnValueOnce(old.promise);
    const { result, rerender, identity } = setup();
    let pending!: Promise<unknown>;
    act(() => {
      pending = result.current.solution(attempt.questionId).catch((error: Error) => error.message);
    });
    identity.owner = "none";
    identity.epoch++;
    rerender({ id: undefined, epoch: identity.epoch });
    await expect(result.current.solution(attempt.questionId)).rejects.toThrow("sessão mudou");
    identity.owner = `user:${userId}`;
    identity.epoch++;
    rerender({ id: userId, epoch: identity.epoch });
    let outcome: unknown;
    await act(async () => {
      old.resolve({
        solution: { questionId: attempt.questionId, answerIndex: 2, explanation: ["private"] },
      });
      outcome = await pending;
    });
    expect(outcome).toContain("sessão mudou");
    expect(mock.solution).toHaveBeenCalledTimes(1);
    expect(result.current.attempts).toEqual([]);
  });
});

describe("ENEM account refresh failure ordering", () => {
  it("does not publish an outdated read failure after a newer attempt was saved", async () => {
    const old = deferred<{ error: string }>();
    const { result } = setup();
    await act(async () => {
      await result.current.reload();
    });
    mock.read.mockReturnValueOnce(old.promise);
    let loading!: Promise<void>;
    act(() => {
      loading = result.current.reload();
    });
    await act(async () => {
      await result.current.record(attempt, requestId);
    });
    await act(async () => {
      old.resolve({ error: "Falha de uma leitura anterior." });
      await loading;
    });
    expect(result.current.error).toBeNull();
    expect(result.current.ready).toBe(true);
    expect(result.current.attempts).toHaveLength(1);
    expect(result.current.attempts[0]?.id).toBe(requestId);
  });
});

describe("ENEM pending submission across quiz remounts", () => {
  it("retains the original nonce after an acknowledgement is lost and releases it only after confirmation", async () => {
    const { result, rerender } = setup();
    mock.read.mockResolvedValueOnce({ snapshot: { ...emptySnapshot, hasPlus: true } });
    await act(async () => {
      await result.current.reload();
    });
    mock.submit.mockRejectedValueOnce(new Error("A confirmação não chegou ao navegador."));
    await expect(result.current.record(attempt, requestId)).rejects.toThrow("confirmação");
    expect(result.current.attempts).toEqual([]);

    // The account store survives navigation; the replacement quiz supplies a new nonce.
    rerender({ id: userId, epoch: 1 });
    await expect(
      result.current.record({ ...attempt, selected: 0 }, secondId),
    ).rejects.toMatchObject({ name: "PendingAttemptConflict", selected: attempt.selected });
    expect(mock.submit).toHaveBeenCalledTimes(1);
    mock.submit.mockResolvedValueOnce({ correction: { ...correction, hasPlus: true } });
    await act(async () => {
      await result.current.record(attempt, secondId);
    });
    expect(mock.submit.mock.calls[1]).toEqual(mock.submit.mock.calls[0]);
    expect(result.current.attempts).toHaveLength(1);
    expect(result.current.attempts[0]?.id).toBe(requestId);

    // Once confirmed, a deliberate Plus retry is a separate, newly keyed attempt.
    mock.submit.mockResolvedValueOnce({
      correction: { ...correction, id: secondId, selected: 2, correct: true, hasPlus: true },
    });
    await act(async () => {
      await result.current.record({ ...attempt, selected: 2 }, secondId);
    });
    expect(mock.submit).toHaveBeenLastCalledWith({
      data: { userId, requestId: secondId, questionId: attempt.questionId, selected: 2 },
    });
    expect(result.current.attempts).toHaveLength(2);
    expect(result.current.attempts.map((row) => row.id)).toEqual([requestId, secondId]);
  });
});

describe("ENEM confirmed submission refusals", () => {
  it("releases a confirmed rejection so a later response can use a new alternative and nonce", async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.reload();
    });
    mock.submit.mockResolvedValueOnce({ error: "O limite diário foi atingido.", code: "rejected" });
    await expect(result.current.record(attempt, requestId)).rejects.toThrow("limite diário");
    expect(result.current.attempts).toEqual([]);

    // A known refusal committed no attempt; after quota/access changes the user may choose again.
    mock.submit.mockResolvedValueOnce({
      correction: { ...correction, id: secondId, selected: 2, correct: true },
    });
    await act(async () => {
      await result.current.record({ ...attempt, selected: 2 }, secondId);
    });
    expect(mock.submit).toHaveBeenCalledTimes(2);
    expect(mock.submit).toHaveBeenLastCalledWith({
      data: { userId, requestId: secondId, questionId: attempt.questionId, selected: 2 },
    });
    expect(result.current.attempts).toHaveLength(1);
    expect(result.current.attempts[0]).toMatchObject({ id: secondId, selected: 2, correct: true });
  });
});
