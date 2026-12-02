import { createFileRoute } from "@tanstack/react-router";
import { Today } from "@/components/enem/StudyPages";
import { useVolta } from "@/lib/volta-store";

export const Route = createFileRoute("/_volta/hoje")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Hoje · ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: TodayPage,
});

function TodayPage() {
  const { state } = useVolta();
  return <Today displayName={state.profile.display_name} />;
}
