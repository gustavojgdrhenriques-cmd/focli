import { createFileRoute } from "@tanstack/react-router";
import { Today } from "@/components/enem/StudyPages";

export const Route = createFileRoute("/_volta/hoje")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Hoje · ENEM — Focli" },
      { name: "description", content: "Sua prática de ENEM do dia no Focli: comece pela missão de hoje." },
      { property: "og:title", content: "Hoje · ENEM — Focli" },
      { property: "og:description", content: "Sua prática de ENEM do dia no Focli: comece pela missão de hoje." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Today,
});
