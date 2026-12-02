import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const listInput = z
  .object({
    area: z.string().max(80).optional(),
    year: z.string().max(8).optional(),
    subject: z.string().max(80).optional(),
    query: z.string().max(120).optional(),
    page: z.number().int().min(1).max(1000).optional(),
    limit: z.number().int().min(1).max(4000).optional(),
    day: z.string().max(2).optional(),
    commented: z.boolean().optional(),
    application: z.string().max(40).optional(),
    promptOnly: z.boolean().optional(),
    ids: z.array(z.string().min(1).max(160)).max(4000).optional(),
    answeredIds: z.array(z.string().min(1).max(160)).max(4000).optional(),
    status: z.enum(["", "new", "answered"]).optional(),
  })
  .strict();

const attemptStamp = z.object({
  questionId: z.string().min(1).max(160),
  at: z.string().min(1).max(40),
});

const missionInput = z
  .object({
    questionId: z.string().min(1).max(160).optional(),
    hasPlus: z.boolean(),
    source: z.enum(["account", "browser"]),
    attempts: z.array(attemptStamp).max(5000),
    now: z.string().max(40).optional(),
  })
  .strict();

const gradeInput = z
  .object({
    questionId: z.string().min(1).max(160),
    selectedOption: z.number().int().min(0).max(4),
  })
  .strict();

const relatedInput = z.object({ questionId: z.string().min(1).max(160) }).strict();

export const enemListQuestions = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => listInput.parse(input))
  .handler(async ({ data }) => {
    const { listQuestions } = await import("./enem/catalog.server");
    return listQuestions(data);
  });

export const enemMissionQuestions = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => missionInput.parse(input))
  .handler(async ({ data }) => {
    const { missionQuestions } = await import("./enem/catalog.server");
    return missionQuestions(data);
  });

export const enemRelatedQuestions = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => relatedInput.parse(input))
  .handler(async ({ data }) => {
    const { relatedQuestions } = await import("./enem/catalog.server");
    return relatedQuestions(data.questionId);
  });

export const enemMaterialPractice = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({})
      .strict()
      .parse(input ?? {}),
  )
  .handler(async () => {
    const { studyPracticeMap } = await import("./enem/catalog.server");
    return { items: studyPracticeMap() };
  });

export const enemAnsweredKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ questionId: z.string().min(1).max(160) })
      .strict()
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const result = await context.supabase
      .from("enem_attempts")
      .select("answer_index")
      .eq("question_id", data.questionId)
      .limit(1);
    const answer = result.data?.[0]?.answer_index;
    if (result.error || answer === undefined) return { correctAnswer: null };
    return { correctAnswer: answer };
  });

export const enemGradeGuestAttempt = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => gradeInput.parse(input))
  .handler(async ({ data }) => {
    const { getCookie, setCookie } = await import("@tanstack/react-start/server");
    const { gradeGuestQuestion } = await import("./enem/catalog.server");
    const { GUEST_QUOTA_COOKIE } = await import("./enem/guest-quota");
    let cookie: string | undefined;
    try {
      cookie = getCookie(GUEST_QUOTA_COOKIE);
    } catch {
      cookie = undefined;
    }
    const graded = gradeGuestQuestion(data.questionId, data.selectedOption, cookie);
    if ("cookie" in graded) {
      try {
        setCookie(GUEST_QUOTA_COOKIE, graded.cookie, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 48,
        });
      } catch {
        /* Tests and non-request calls still return the grade. */
      }
      const { cookie: _cookie, ...result } = graded;
      return result;
    }
    return graded;
  });
