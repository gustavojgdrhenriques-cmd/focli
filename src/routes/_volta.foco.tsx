import { createFileRoute, redirect } from "@tanstack/react-router";

const FOCUS_MINUTES = [5, 15, 25, 45];

export const Route = createFileRoute("/_volta/foco")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { min?: number } => {
    const minutes = Number(search["min"]);
    return FOCUS_MINUTES.includes(minutes) ? { min: minutes } : {};
  },
  beforeLoad: () => {
    throw redirect({ to: "/plano-de-estudos-enem", statusCode: 301, replace: true });
  },
});
