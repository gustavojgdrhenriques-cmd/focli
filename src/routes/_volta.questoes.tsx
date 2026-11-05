import { createFileRoute } from "@tanstack/react-router";
import { AREAS, QUESTIONS, type Area } from "@/lib/enem/catalog";
import { Bank } from "@/components/enem/StudyPages";
import { Mission, Quiz } from "@/components/enem/Quiz";

type QuestionSearch = {
  area?: Area | undefined;
  questao?: string | undefined;
  sessao?: "missao" | "revisao" | undefined;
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
  }),
  head: () => ({
    meta: [{ title: "Questões do ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: QuestionsPage,
});

function QuestionsPage() {
  const { area, questao, sessao } = Route.useSearch();
  if (sessao === "missao") return <Mission />;
  const selected = QUESTIONS.find((question) => question.id === questao);
  if (selected) {
    const retry = sessao === "revisao";
    return <Quiz key={selected.id + (retry ? "-retry" : "")} question={selected} retry={retry} />;
  }
  return <Bank key={area ?? "all"} initialArea={area} />;
}
