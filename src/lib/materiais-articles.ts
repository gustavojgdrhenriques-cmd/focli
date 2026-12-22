import cadernoDeErrosBody from "@/content/materiais/caderno-de-erros-enem.md?raw";
import comoEstudarBody from "@/content/materiais/como-estudar-por-questoes-enem.md?raw";
import melhorSiteBody from "@/content/materiais/melhor-site-questoes-enem.md?raw";
import questoesBody from "@/content/materiais/questoes-enem-com-gabarito.md?raw";
import { SITE_ORIGIN } from "@/lib/seo";

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

// Single source for Article JSON-LD, the sitemap lastmod and the byline.
// Bump both fields if the real publish day is not 2026-12-12.
export const MATERIAIS_ARTICLE_DATES = {
  datePublished: "2026-12-12",
  dateModified: "2026-12-12",
} as const;

export type MateriaisArticle = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  breadcrumb: string;
  body: string;
  datePublished: string;
  dateModified: string;
  hubDescription?: string;
  ogImage?: string;
};

export const MATERIAIS_ARTICLES: readonly MateriaisArticle[] = [
  {
    slug: "questoes-enem-com-gabarito",
    title: "Questões do ENEM com gabarito: pratique online grátis",
    description:
      "Resolva questões oficiais do ENEM com gabarito na hora, direto no navegador. Comece grátis com até 5 questões por dia e veja onde errou.",
    h1: "Questões do ENEM com gabarito: como praticar online",
    breadcrumb: "Questões do ENEM com gabarito",
    body: questoesBody,
    datePublished: MATERIAIS_ARTICLE_DATES.datePublished,
    dateModified: MATERIAIS_ARTICLE_DATES.dateModified,
  },
  {
    slug: "caderno-de-erros-enem",
    title: "Caderno de erros para o ENEM: como fazer e o do Focli Plus",
    description:
      "Veja o que é um caderno de erros, o que anotar em cada questão e como revisar. No Focli Plus, o Caderno de Erros reúne as questões que você errou.",
    h1: "Caderno de erros para o ENEM: como fazer e usar",
    breadcrumb: "Caderno de erros para o ENEM",
    body: cadernoDeErrosBody,
    datePublished: MATERIAIS_ARTICLE_DATES.datePublished,
    dateModified: MATERIAIS_ARTICLE_DATES.dateModified,
  },
  {
    slug: "como-estudar-por-questoes-enem",
    title: "Como estudar por questões para o ENEM: passo a passo",
    description:
      "Aprenda a estudar por questões para o ENEM: como escolher o bloco, quando ver o gabarito e como usar os erros para decidir o que revisar.",
    h1: "Como estudar por questões para o ENEM",
    breadcrumb: "Como estudar por questões para o ENEM",
    body: comoEstudarBody,
    datePublished: MATERIAIS_ARTICLE_DATES.datePublished,
    dateModified: MATERIAIS_ARTICLE_DATES.dateModified,
  },
  {
    slug: "melhor-site-questoes-enem",
    title: "Melhor site de questões ENEM: o que comparar | Focli",
    description:
      "Melhor site de questões ENEM: compare origem, gabarito e acesso grátis. Na Focli: 3.100+ questões do Inep e 5 grátis por dia.",
    h1: "Melhor site de questões ENEM: como comparar e escolher",
    breadcrumb: "Melhor site de questões ENEM",
    body: melhorSiteBody,
    datePublished: "2026-12-22",
    dateModified: "2026-12-22",
    hubDescription:
      "Compare origem das questões, gabarito, acesso grátis e revisão de erros antes de escolher onde praticar.",
    ogImage: `${SITE_ORIGIN}/materiais/melhor-site-questoes-enem/og.png`,
  },
];

function articleDateLabel(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return "";
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return "";
  return `${Number(match[3])} de ${month} de ${match[1]}`;
}

export function materiaisArticleByline(article?: MateriaisArticle): string {
  const published = articleDateLabel(
    article?.datePublished ?? MATERIAIS_ARTICLE_DATES.datePublished,
  );
  const modified = articleDateLabel(article?.dateModified ?? MATERIAIS_ARTICLE_DATES.dateModified);
  return `Por Equipe Focli · Publicado em ${published} · Atualizado em ${modified}`;
}

export function getMateriaisArticle(slug: string): MateriaisArticle | undefined {
  return MATERIAIS_ARTICLES.find((article) => article.slug === slug);
}

export function materiaisArticlePath(slug: string): string {
  return `/materiais/${slug}`;
}

export function materiaisSitemapEntries(): { path: string; lastmod: string }[] {
  return MATERIAIS_ARTICLES.map((article) => ({
    path: materiaisArticlePath(article.slug),
    lastmod: article.dateModified,
  }));
}

export function materiaisArticleStructuredData(article: MateriaisArticle) {
  const url = `${SITE_ORIGIN}${materiaisArticlePath(article.slug)}`;
  return {
    article: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.h1,
      description: article.description,
      inLanguage: "pt-BR",
      author: { "@type": "Organization", name: "Equipe Focli", url: SITE_ORIGIN },
      publisher: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
      mainEntityOfPage: url,
      datePublished: article.datePublished,
      dateModified: article.dateModified,
    },
    breadcrumb: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Focli", item: `${SITE_ORIGIN}/` },
        { "@type": "ListItem", position: 2, name: "Materiais", item: `${SITE_ORIGIN}/materiais` },
        { "@type": "ListItem", position: 3, name: article.breadcrumb, item: url },
      ],
    },
  };
}
