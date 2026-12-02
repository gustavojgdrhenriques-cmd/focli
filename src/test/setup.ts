import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

vi.mock("@/lib/enem-catalog.functions", async () => {
  const server = await import("@/lib/enem/catalog.server");
  return {
    enemListQuestions: ({ data }: { data: Parameters<typeof server.listQuestions>[0] }) =>
      server.listQuestions(data),
    enemMissionQuestions: ({ data }: { data: Parameters<typeof server.missionQuestions>[0] }) => {
      const result = server.missionQuestions(data);
      return {
        questions: result.questions.flatMap((item) => {
          const full = server.QUESTIONS_BY_ID.get(item.id);
          return full ? [full] : [];
        }),
      };
    },
    enemRelatedQuestions: ({ data }: { data: { questionId: string } }) =>
      server.relatedQuestions(data.questionId),
    enemMaterialPractice: () => ({ items: server.studyPracticeMap() }),
    enemAnsweredKey: vi.fn(() => ({ correctAnswer: null })),
    enemGradeGuestAttempt: ({ data }: { data: { questionId: string; selectedOption: number } }) => {
      const graded = server.gradeGuestQuestion(data.questionId, data.selectedOption, undefined);
      if ("cookie" in graded) {
        const { cookie: _cookie, ...result } = graded;
        return result;
      }
      return graded;
    },
  };
});

if (typeof window !== "undefined") {
  Object.defineProperty(window, "scrollTo", {
    writable: true,
    value: () => {},
  });

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
    }),
  });
}
