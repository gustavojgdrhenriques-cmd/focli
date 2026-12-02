import { createFileRoute } from "@tanstack/react-router";
import { Progress } from "@/components/enem/Progress";
export const Route = createFileRoute("/_volta/progresso-enem")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Progresso no ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: Progress,
});
