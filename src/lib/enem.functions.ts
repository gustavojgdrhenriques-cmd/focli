import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  solutionInput,
  solutionSchema,
  accountInput,
  correctionSchema,
  studySnapshotSchema,
  submitInput,
} from "./enem/contracts";

function failure(error: { code?: string; message?: string }): string {
  if (["daily_limit", "daily_limit_reached"].includes(error.message ?? ""))
    return "Você atingiu o limite de cinco questões de hoje. Volte amanhã ou conheça o Plus.";
  if (["plus_required", "plus_required_to_retry"].includes(error.message ?? ""))
    return "Para refazer uma questão respondida, é necessário ter o Plus ativo.";
  if (error.message === "idempotency_conflict")
    return "Esta tentativa já foi registrada com outra resposta. Reabra a questão.";
  return "Não foi possível salvar no Supabase. Tente novamente com a mesma resposta.";
}

export const enemStudySnapshot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accountInput.parse(input))
  .handler(async ({ context, data }) => {
    if (context.userId !== data.userId) return { error: "Sua sessão mudou. Reabra a página." };
    const result = await context.supabase.rpc("enem_study_snapshot");
    const parsed = studySnapshotSchema.safeParse(result.data);
    if (result.error || !parsed.success || parsed.data.userId !== context.userId)
      return { error: "Não foi possível carregar sua prática do Supabase. Tente novamente." };
    return { snapshot: parsed.data };
  });

export const enemSubmitAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => submitInput.parse(input))
  .handler(async ({ context, data }) => {
    if (context.userId !== data.userId) return { error: "Sua sessão mudou. Reabra a página." };
    const result = await context.supabase.rpc("enem_submit_attempt", {
      p_request_id: data.requestId,
      p_question_id: data.questionId,
      p_selected: data.selected,
    });
    if (result.error)
      return {
        error: failure(result.error),
        code: [
          "daily_limit",
          "daily_limit_reached",
          "plus_required",
          "plus_required_to_retry",
          "idempotency_conflict",
          "invalid_attempt",
          "unknown_question",
          "authentication_required",
        ].includes(result.error.message)
          ? ("rejected" as const)
          : null,
      };
    const parsed = correctionSchema.safeParse(result.data);
    if (
      !parsed.success ||
      parsed.data.id !== data.requestId ||
      parsed.data.questionId !== data.questionId ||
      parsed.data.selected !== data.selected
    )
      return {
        error: "Não foi possível confirmar esta tentativa. Tente novamente com a mesma resposta.",
      };
    const correction = parsed.data;
    if (!correction.hasPlus) return { correction };
    const { getOptionReasons } = await import("./enem/option-feedback.server");
    const optionExplanations = getOptionReasons(correction.questionId, correction.answerIndex);
    return { correction: optionExplanations ? { ...correction, optionExplanations } : correction };
  });

export const enemStudySolution = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => solutionInput.parse(input))
  .handler(async ({ context, data }) => {
    if (context.userId !== data.userId) return { error: "Sua sessão mudou. Reabra a página." };
    const result = await context.supabase.rpc("enem_study_solution", {
      p_question_id: data.questionId,
    });
    if (result.error)
      return {
        error:
          result.error.message === "plus_required"
            ? "O Plus precisa estar ativo para consultar explicações."
            : "Não foi possível carregar a explicação. Tente novamente.",
      };
    const parsed = solutionSchema.safeParse(result.data);
    if (!parsed.success || parsed.data.questionId !== data.questionId)
      return { error: "Não foi possível confirmar a explicação. Tente novamente." };
    const solution = parsed.data;
    const { getOptionReasons } = await import("./enem/option-feedback.server");
    const optionExplanations = getOptionReasons(solution.questionId, solution.answerIndex);
    return { solution: optionExplanations ? { ...solution, optionExplanations } : solution };
  });
