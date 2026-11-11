import { createFileRoute } from "@tanstack/react-router";
import { MockExam } from "@/components/enem/MockExam";

export const Route = createFileRoute("/_volta/simulados")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Simulados ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: MockExam,
});
