import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_volta/planos-enem")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/premium", statusCode: 308, replace: true });
  },
});
