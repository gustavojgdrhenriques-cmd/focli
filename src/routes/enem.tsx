import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/enem")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 308, replace: true });
  },
});
