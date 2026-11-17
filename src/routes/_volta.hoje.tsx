import { createFileRoute } from "@tanstack/react-router";
import { Today } from "@/components/enem/StudyPages";

export const Route = createFileRoute("/_volta/hoje")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Jogar · ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: Today,
});
