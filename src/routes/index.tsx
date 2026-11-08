import { createFileRoute } from "@tanstack/react-router";
import { EnemLanding } from "@/components/enem/EnemLanding";
import { HOME_FAQ } from "@/lib/faq";
import { pageSeo, SITE_ORIGIN } from "@/lib/seo";

const TITLE = "Questões do ENEM para praticar todo dia — Focli";
const DESCRIPTION =
  "Pratique questões oficiais do ENEM, veja o gabarito após responder e acompanhe seu progresso. Comece grátis com até 5 questões por dia.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      ...pageSeo("/").meta,
    ],
    links: pageSeo("/").links,
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: HOME_FAQ.map(([question, answer]) => ({
            "@type": "Question",
            name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": `${SITE_ORIGIN}/#organization`,
              name: "Focli",
              url: `${SITE_ORIGIN}/`,
            },
            {
              "@type": "WebSite",
              "@id": `${SITE_ORIGIN}/#website`,
              name: "Focli",
              url: `${SITE_ORIGIN}/`,
              inLanguage: "pt-BR",
              publisher: { "@id": `${SITE_ORIGIN}/#organization` },
            },
            {
              "@type": "SoftwareApplication",
              "@id": `${SITE_ORIGIN}/#application`,
              name: "Focli — prática para o ENEM",
              url: `${SITE_ORIGIN}/`,
              applicationCategory: "EducationalApplication",
              operatingSystem: "Web",
              inLanguage: "pt-BR",
              description: DESCRIPTION,
              publisher: { "@id": `${SITE_ORIGIN}/#organization` },
            },
          ],
        }),
      },
    ],
  }),
  component: EnemLanding,
});
