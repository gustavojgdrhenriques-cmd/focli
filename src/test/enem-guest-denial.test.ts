import { expect, it, vi } from "vitest";

// Exercise the retired server handler itself, not the global catalog test mock.
vi.unmock("@/lib/enem-catalog.functions");
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (input: unknown) => input;
    const chain = {
      middleware: () => chain,
      inputValidator: (fn: typeof validate) => { validate = fn; return chain; },
      handler: (fn: (args: unknown) => unknown) => (args: { data: unknown }) =>
        fn({ ...args, data: validate(args.data) }),
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { enemGradeGuestAttempt } from "@/lib/enem-catalog.functions";

it("denies direct guest corrections without returning any answer or accepting a quota cookie", async () => {
  const invoke = enemGradeGuestAttempt as unknown as (args: { data: unknown }) => Promise<unknown>;
  for (const questionId of ["2024-regular-d2-cd7-140", "unknown-question"]) {
    const result = await invoke({ data: { questionId, selectedOption: 0 } });
    expect(result).toEqual({
      error: "Entre ou crie uma conta gratuita para verificar sua resposta.",
      code: "auth_required",
    });
  }
  expect(() => invoke({ data: { questionId: "x", selectedOption: 0, cookie: "forged" } })).toThrow();
});
