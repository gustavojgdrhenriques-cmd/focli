import { createFileRoute, useLocation } from "@tanstack/react-router";
import { Notebook } from "@/components/enem/StudyPages";
import { readReviewFilters } from "@/lib/enem/review";

export const Route = createFileRoute("/_volta/caderno-de-erros")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Caderno de Erros — Focli" },
      { name: "description", content: "Reveja as questões do ENEM que você errou e pratique de novo no Focli." },
      { property: "og:title", content: "Caderno de Erros — Focli" },
      { property: "og:description", content: "Reveja as questões do ENEM que você errou e pratique de novo no Focli." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NotebookPage,
});

function NotebookPage() {
  const storedFilters = useLocation({ select: (location) => location.state.focliEnemReview });
  return <Notebook reviewFilters={readReviewFilters(storedFilters)} />;
}
