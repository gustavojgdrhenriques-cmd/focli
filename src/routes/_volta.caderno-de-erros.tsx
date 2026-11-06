import { createFileRoute } from "@tanstack/react-router";
import { Notebook } from "@/components/enem/StudyPages";

export const Route = createFileRoute("/_volta/caderno-de-erros")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Caderno de Erros — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: Notebook,
});
