import { createFileRoute, useLocation } from "@tanstack/react-router";
import { AREAS, QUESTIONS_BY_ID, SUBJECTS, type Area } from "@/lib/enem/catalog";
import { createBankView, readBankView } from "@/lib/enem/bank-view";
import { readReviewFilters } from "@/lib/enem/review";
import { Bank } from "@/components/enem/StudyPages";
import { Mission, Quiz } from "@/components/enem/Quiz";

type QuestionSearch = {
  area?: Area | undefined;
  subject?: string | undefined;
  questao?: string | undefined;
  sessao?: "missao" | "revisao" | undefined;
};

export const Route = createFileRoute("/_volta/questoes")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): QuestionSearch => ({
    area: AREAS.find((area) => area === search["area"]),
    subject: Object.values(SUBJECTS)
      .flat()
      .find((subject) => subject === search["subject"]),
    questao: typeof search["questao"] === "string" ? search["questao"] : undefined,
    sessao:
      search["sessao"] === "missao" || search["sessao"] === "revisao"
        ? search["sessao"]
        : undefined,
  }),
  head: () => ({
    meta: [{ title: "Questões do ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: QuestionsPage,
});

function QuestionsPage() {
  const { area, subject, questao, sessao } = Route.useSearch();
  const navigate = Route.useNavigate();
  const storedBank = useLocation({ select: (location) => location.state.focliEnemBank });
  const storedReview = useLocation({ select: (location) => location.state.focliEnemReview });
  const bankView = readBankView(storedBank);
  if (sessao === "missao") return <Mission />;
  const selected = questao ? QUESTIONS_BY_ID.get(questao) : undefined;
  if (selected) {
    const retry = sessao === "revisao";
    return (
      <Quiz
        key={selected.id + (retry ? "-retry" : "")}
        question={selected}
        retry={retry}
        bankView={retry ? undefined : bankView}
        reviewFilters={retry ? readReviewFilters(storedReview) : undefined}
      />
    );
  }
  return (
    <Bank
      view={bankView ?? createBankView(area, subject)}
      onViewChange={(next) => {
        void navigate({
          to: "/questoes",
          search: { area, subject },
          state: { focliEnemBank: next },
          replace: true,
          resetScroll: false,
        });
      }}
    />
  );
}
