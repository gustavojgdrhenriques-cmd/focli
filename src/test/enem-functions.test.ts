import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (input: unknown) => input;
    const chain = {
      middleware: () => chain,
      inputValidator: (fn: typeof validate) => {
        validate = fn;
        return chain;
      },
      handler: (fn: (args: unknown) => unknown) => (args: { data: unknown; context: unknown }) =>
        fn({ ...args, data: validate(args.data) }),
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { enemStudySnapshot, enemSubmitAttempt, enemStudySolution } from "@/lib/enem.functions";

const userId = "22222222-2222-4222-8222-222222222222";
const otherId = "33333333-3333-4333-8333-333333333333";
const requestId = "44444444-4444-4444-8444-444444444444";
const questionId = "enem-2024-regular-1";
const input = { userId, requestId, questionId, selected: 1 };
const attempt = {
  id: requestId,
  questionId,
  selected: 1,
  correct: false,
  at: "2026-11-07T12:00:00+00:00",
};
const correction = { ...attempt, answerIndex: 2, explanation: null, hasPlus: false };
const rpc = vi.fn();
const context = { userId, supabase: { rpc } };
// Exercise the real validators/handlers; authentication middleware and network are mocked.
const invoke = async (fn: unknown, data: unknown) =>
  (fn as (args: unknown) => Promise<Record<string, unknown>>)({ context, data });

beforeEach(() => {
  rpc.mockReset();
});

describe("ENEM authenticated server handlers", () => {
  it("rejects invalid identifiers and alternatives before contacting the database", async () => {
    for (const change of [
      { userId: "invalid" },
      { requestId: "invalid" },
      { selected: -1 },
      { selected: 5 },
      { selected: 1.2 },
      { questionId: "" },
    ]) {
      await expect(invoke(enemSubmitAttempt, { ...input, ...change })).rejects.toThrow();
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects a stale expected account before either RPC", async () => {
    expect(await invoke(enemStudySnapshot, { userId: otherId })).toHaveProperty("error");
    expect(await invoke(enemSubmitAttempt, { ...input, userId: otherId })).toHaveProperty("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("sends only the selected alternative and idempotency key, ignoring client grading and timestamps", async () => {
    rpc.mockResolvedValue({ data: correction, error: null });
    expect(
      await invoke(enemSubmitAttempt, {
        ...input,
        correct: true,
        at: "2030-01-01T00:00:00Z",
        answerIndex: 1,
        hasPlus: true,
      }),
    ).toEqual({ correction });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("enem_submit_attempt", {
      p_request_id: requestId,
      p_question_id: questionId,
      p_selected: 1,
    });
  });

  it("accepts only a valid snapshot belonging to the authenticated account", async () => {
    const snapshot = { userId, hasPlus: false, attempts: [attempt] };
    rpc.mockResolvedValueOnce({ data: snapshot, error: null });
    expect(await invoke(enemStudySnapshot, { userId })).toEqual({ snapshot });
    expect(rpc).toHaveBeenCalledWith("enem_study_snapshot");
    for (const data of [
      { ...snapshot, userId: otherId },
      { ...snapshot, hasPlus: "true" },
      { ...snapshot, attempts: [{ ...attempt, selected: 7 }] },
      null,
    ]) {
      rpc.mockResolvedValueOnce({ data, error: null });
      expect(await invoke(enemStudySnapshot, { userId })).toHaveProperty("error");
    }
  });

  it("does not accept apparently valid data accompanying a database failure", async () => {
    rpc.mockResolvedValue({
      data: correction,
      error: { code: "XX000", message: "internal table secret" },
    });
    const result = await invoke(enemSubmitAttempt, input);
    expect(result).toMatchObject({ code: null });
    expect(result).toHaveProperty("error");
    expect(JSON.stringify(result)).not.toContain("internal table secret");
    rpc.mockResolvedValue({
      data: { userId, hasPlus: true, attempts: [] },
      error: { message: "failed" },
    });
    expect(await invoke(enemStudySnapshot, { userId })).toHaveProperty("error");
  });

  it("rejects forged or mismatched corrections instead of revealing a result", async () => {
    for (const data of [
      { ...correction, id: otherId },
      { ...correction, questionId: "different-question" },
      { ...correction, selected: 0 },
      { ...correction, correct: true },
      { ...correction, answerIndex: 9 },
      { ...correction, at: "invalid-date" },
      { ...correction, explanation: "invalid" },
      null,
    ]) {
      rpc.mockResolvedValueOnce({ data, error: null });
      expect(await invoke(enemSubmitAttempt, input)).toHaveProperty("error");
    }
  });

  it("returns useful quota, Plus and idempotency conflict messages without exposing SQL details", async () => {
    for (const [message, expected] of [
      ["daily_limit", "cinco questões"],
      ["plus_required", "Plus ativo"],
      ["idempotency_conflict", "outra resposta"],
    ]) {
      rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message } });
      const result = await invoke(enemSubmitAttempt, input);
      expect(result["error"]).toContain(expected);
      expect(result).toMatchObject({ code: "rejected" });
    }
  });

  it("preserves server correction and Plus explanation for the matching attempt", async () => {
    const premium = {
      ...correction,
      hasPlus: true,
      explanation: ["Resolução editorial verificada."],
    };
    rpc.mockResolvedValue({ data: premium, error: null });
    expect(await invoke(enemSubmitAttempt, input)).toEqual({ correction: premium });
  });
});

describe("Reviewed alternative explanations", () => {
  const reviewedQuestion = "2024-regular-d2-cd7-140";
  const reviewedInput = { ...input, questionId: reviewedQuestion, selected: 0 };
  const reviewedCorrection = {
    ...correction,
    questionId: reviewedQuestion,
    selected: 0,
    answerIndex: 1,
  };

  it("adds all five explanations only to a Plus correction with the matching official key", async () => {
    rpc.mockResolvedValueOnce({ data: reviewedCorrection, error: null });
    expect(await invoke(enemSubmitAttempt, reviewedInput)).toEqual({
      correction: reviewedCorrection,
    });
    rpc.mockResolvedValueOnce({
      data: { ...reviewedCorrection, hasPlus: true, answerIndex: 2 },
      error: null,
    });
    expect(await invoke(enemSubmitAttempt, reviewedInput)).not.toHaveProperty(
      "correction.optionExplanations",
    );
    rpc.mockResolvedValueOnce({ data: { ...reviewedCorrection, hasPlus: true }, error: null });
    const result = await invoke(enemSubmitAttempt, reviewedInput);
    expect(result).toHaveProperty(
      "correction.optionExplanations",
      Array.from({ length: 5 }, () => expect.any(String)),
    );
  });

  it("supplies the same rationale for an owned error and respects the RPC denial", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "solution_unavailable" } });
    expect(
      await invoke(enemStudySolution, { userId, questionId: reviewedQuestion }),
    ).not.toHaveProperty("solution");
    rpc.mockResolvedValueOnce({
      data: { questionId: reviewedQuestion, answerIndex: 1, explanation: [] },
      error: null,
    });
    expect(
      await invoke(enemStudySolution, { userId, questionId: reviewedQuestion }),
    ).toHaveProperty(
      "solution.optionExplanations",
      Array.from({ length: 5 }, () => expect.any(String)),
    );
  });
});

describe("ENEM account solution handlers", () => {
  it("rejects invalid or stale-account requests before reading a solution", async () => {
    await expect(invoke(enemStudySolution, { userId, questionId: "" })).rejects.toThrow();
    expect(await invoke(enemStudySolution, { userId: otherId, questionId })).toHaveProperty(
      "error",
    );
    expect(rpc).not.toHaveBeenCalled();
  });

  it("accepts only the requested question and a complete solution contract", async () => {
    const solution = { questionId, answerIndex: 2, explanation: ["Uma explicação verificada."] };
    rpc.mockResolvedValueOnce({ data: solution, error: null });
    expect(await invoke(enemStudySolution, { userId, questionId })).toEqual({ solution });
    expect(rpc).toHaveBeenCalledWith("enem_study_solution", { p_question_id: questionId });
    for (const data of [
      { ...solution, questionId: "another-question" },
      { ...solution, answerIndex: 5 },
      { ...solution, explanation: null },
      { ...solution, explanation: "invalid" },
      null,
    ]) {
      rpc.mockResolvedValueOnce({ data, error: null });
      expect(await invoke(enemStudySolution, { userId, questionId })).toHaveProperty("error");
    }
  });

  it("does not reveal a solution when the database denies Plus or ownership access", async () => {
    for (const message of ["plus_required", "question_not_in_errors"]) {
      rpc.mockResolvedValueOnce({
        data: { questionId, answerIndex: 2, explanation: ["hidden"] },
        error: { code: "P0001", message },
      });
      const result = await invoke(enemStudySolution, { userId, questionId });
      expect(result).toHaveProperty("error");
      expect(result).not.toHaveProperty("solution");
      expect(JSON.stringify(result)).not.toContain("hidden");
    }
  });
});
