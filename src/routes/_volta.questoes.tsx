import { createFileRoute, useLocation } from "@tanstack/react-router";
import { AREAS, type Area } from "@/lib/enem/catalog";
import { useEnemQuestion } from "@/lib/enem/use-enem-catalog";
import { PracticeFeedback } from "@/components/enem/PracticeContext";
import { createBankView, readBankView } from "@/lib/enem/bank-view";
import { readReviewFilters } from "@/lib/enem/review";
import { Bank } from "@/components/enem/StudyPages";
import { Mission, Quiz } from "@/components/enem/Quiz";

type QuestionSearch = {
  area?: Area | undefined;
  questao?: string | undefined;
  sessao?: "missao" | "revisao" | undefined;
  origem?: string | undefined;
};

export const Route = createFileRoute("/_volta/questoes")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): QuestionSearch => ({
    area: AREAS.find((area) => area === search["area"]),
    questao: typeof search["questao"] === "string" ? search["questao"] : undefined,
    sessao:
      search["sessao"] === "missao" || search["sessao"] === "revisao"
        ? search["sessao"]
        : undefined,
    origem: typeof search["origem"] === "string" ? search["origem"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Questões do ENEM — Focli" },
      {
        name: "description",
        content:
          "Pratique questões do ENEM por área no Focli e confira a correção de cada resposta.",
      },
      { property: "og:title", content: "Questões do ENEM — Focli" },
      {
        property: "og:description",
        content:
          "Pratique questões do ENEM por área no Focli e confira a correção de cada resposta.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: QuestionsPage,
});

function QuestionRoute({
  questionId,
  retry,
  bankView,
  reviewFilters,
  origem,
}: {
  questionId: string;
  retry: boolean;
  bankView: ReturnType<typeof readBankView>;
  reviewFilters: ReturnType<typeof readReviewFilters>;
  origem?: string | undefined;
}) {
  const query = useEnemQuestion(questionId);
  if (query.isPending) return <PracticeFeedback />;
  const question = query.data?.questions[0];
  if (query.isError || !question) {
    return (
      <p role="alert" className="text-sm">
        Não foi possível carregar esta questão.
      </p>
    );
  }
  return (
    <Quiz
      key={question.id + (retry ? "-retry" : "")}
      question={question}
      retry={retry}
      bankView={bankView}
      reviewFilters={reviewFilters}
      origem={origem}
    />
  );
}

function QuestionsPage() {
  const { area, questao, sessao, origem } = Route.useSearch();
  const navigate = Route.useNavigate();
  const storedBank = useLocation({ select: (location) => location.state.focliEnemBank });
  const storedReview = useLocation({ select: (location) => location.state.focliEnemReview });
  const bankView = readBankView(storedBank);
  if (sessao === "missao") return <Mission origem={origem} />;
  if (questao) {
    return (
      <QuestionRoute
        questionId={questao}
        retry={sessao === "revisao"}
        bankView={sessao === "revisao" ? undefined : bankView}
        reviewFilters={sessao === "revisao" ? readReviewFilters(storedReview) : undefined}
        origem={origem}
      />
    );
  }
  return (
    <Bank
      view={bankView ?? createBankView(area)}
      onViewChange={(next) => {
        void navigate({
          to: "/questoes",
          search: { area },
          state: { focliEnemBank: next },
          replace: true,
          resetScroll: false,
        });
      }}
    />
  );
}
