import { useQuery } from "@tanstack/react-query";
import type { Attempt } from "./attempts";
import {
  enemListQuestions,
  enemMaterialPractice,
  enemMissionQuestions,
  enemRelatedQuestions,
} from "@/lib/enem-catalog.functions";

export function useEnemMission(
  attempts: readonly Attempt[],
  source: "account" | "browser",
  hasPlus: boolean,
) {
  const stamp = attempts.map((attempt) => attempt.questionId + attempt.at).join("|");
  return useQuery({
    queryKey: ["enem-mission", source, hasPlus, stamp],
    placeholderData: (previous) => previous,
    queryFn: () =>
      enemMissionQuestions({
        data: {
          hasPlus,
          source,
          attempts: attempts.map(({ questionId, at }) => ({ questionId, at })),
        },
      }),
  });
}

export function useEnemQuestion(questionId: string | undefined) {
  return useQuery({
    queryKey: ["enem-question", questionId],
    enabled: Boolean(questionId),
    queryFn: () =>
      enemMissionQuestions({
        data: { questionId, hasPlus: false, source: "browser", attempts: [] },
      }),
  });
}

export function useEnemQuestionsByIds(ids: readonly string[]) {
  const key = [...ids].sort().join("|");
  return useQuery({
    queryKey: ["enem-questions", key],
    enabled: ids.length > 0,
    queryFn: () =>
      enemListQuestions({
        data: {
          ids: [...ids].slice(0, 4000),
          page: 1,
          limit: Math.min(4000, Math.max(ids.length, 1)),
        },
      }),
  });
}

export function useEnemRelated(questionId: string) {
  return useQuery({
    queryKey: ["enem-related", questionId],
    queryFn: () => enemRelatedQuestions({ data: { questionId } }),
  });
}

export function useEnemCatalogYears() {
  return useQuery({
    queryKey: ["enem-catalog-years"],
    staleTime: Infinity,
    queryFn: () => enemListQuestions({ data: { page: 1, limit: 1 } }),
    select: (data) => data.years,
  });
}

export function useEnemMaterialPractice() {
  return useQuery({
    queryKey: ["enem-material-practice"],
    queryFn: () => enemMaterialPractice({ data: {} }),
  });
}
