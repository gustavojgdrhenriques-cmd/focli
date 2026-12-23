import { createFileRoute } from "@tanstack/react-router";
import { EnemLanding } from "@/components/enem/EnemLanding";
import { HOME_FAQ } from "@/lib/faq";
import { pageSeo, SITE_ORIGIN } from "@/lib/seo";
import focliLogo from "@/assets/focli-mark.png.asset.json";
import homeShare from "@/assets/focli-home-share.png.asset.json";

const TITLE = "Questões do ENEM para praticar todo dia — Focli";
const DESCRIPTION =
  "Pratique questões oficiais do ENEM, veja o gabarito após responder e acompanhe seu progresso. Comece grátis com até 5 questões por dia.";
const SHARE_IMAGE = new URL(homeShare.url, SITE_ORIGIN).href;
const LOGO_IMAGE = new URL(focliLogo.url, SITE_ORIGIN).href;

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SHARE_IMAGE },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Logo do Focli: símbolo F preto com um ponto abaixo sobre fundo branco." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: SHARE_IMAGE },
      { name: "twitter:image:alt", content: "Logo oficial do Focli." },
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
              logo: {
                "@type": "ImageObject",
                url: LOGO_IMAGE,
                width: 512,
                height: 512,
              },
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
