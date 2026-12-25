import type { Area } from "@/lib/enem/catalog";
import { ASSUNTOS_SUBJECT_SLUGS, SITE_ORIGIN } from "@/lib/seo";

export { ASSUNTOS_SUBJECT_SLUGS };

export type AssuntoSubjectSlug = (typeof ASSUNTOS_SUBJECT_SLUGS)[number];

export type AssuntoSubjectSummary = {
  area: Area;
  subject: string;
  subjectSlug: string;
  day: 1 | 2;
  summary: string;
  count: number;
};

export type RawAssuntoCluster = {
  eixo: string;
  competency: string;
  enemPattern: string;
};

export type RawAssuntoSubject = AssuntoSubjectSummary & {
  clusters: RawAssuntoCluster[];
};

export type RawAssuntoTuple = [
  slug: string,
  name: string,
  subjectIdx: number,
  clusterIdx: number,
  focus: string,
  keyRule: string,
  trap: string,
  relatedIndices: [number, number, number, number],
];

export type RawAssuntosServerRecords = {
  datePublished: string;
  dateModified: string;
  subjects: RawAssuntoSubject[];
  topics: RawAssuntoTuple[];
};

export type AssuntoTopicSummary = {
  slug: string;
  name: string;
  subject: string;
  subjectSlug: string;
  area: Area;
  day: 1 | 2;
  eixo: string;
  description: string;
};

export type AssuntoHubData = {
  datePublished: string;
  dateModified: string;
  totalTopics: number;
  filteredTotal: number;
  page: number;
  totalPages: number;
  subjects: AssuntoSubjectSummary[];
  topics: AssuntoTopicSummary[];
};

export type AssuntoSubjectClusterGroup = {
  eixo: string;
  competency: string;
  enemPattern: string;
  topics: AssuntoTopicSummary[];
};

export type AssuntoSubjectPageData = {
  datePublished: string;
  dateModified: string;
  subject: AssuntoSubjectSummary;
  clusters: AssuntoSubjectClusterGroup[];
  otherSubjects: AssuntoSubjectSummary[];
};

export type AssuntoPageData = {
  slug: string;
  name: string;
  title: string;
  description: string;
  h1: string;
  subject: string;
  subjectSlug: string;
  area: Area;
  day: 1 | 2;
  eixo: string;
  competency: string;
  datePublished: string;
  dateModified: string;
  body: string;
  faq: [string, string][];
  related: { slug: string; name: string; eixo: string }[];
};

export function assuntoPath(slug: string): string {
  return `/assuntos/${slug}`;
}

export function assuntoSubjectPath(subjectSlug: string): string {
  return `/assuntos/materia/${subjectSlug}`;
}

export function assuntosHubStructuredData(
  subjects: readonly AssuntoSubjectSummary[],
  total: number,
) {
  const url = `${SITE_ORIGIN}/assuntos`;
  return {
    collection: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Assuntos do ENEM por matéria (${total} guias de estudo)`,
      description: `Biblioteca completa com ${total} guias de assuntos do ENEM divididos nas 14 matérias oficiais das 4 áreas de conhecimento.`,
      url,
      inLanguage: "pt-BR",
      isPartOf: { "@type": "WebSite", name: "Focli", url: SITE_ORIGIN },
    },
    itemList: {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Matérias do ENEM na Focli",
      numberOfItems: subjects.length,
      itemListElement: subjects.map((subject, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${subject.subject} no ENEM (${subject.count} assuntos)`,
        url: `${SITE_ORIGIN}${assuntoSubjectPath(subject.subjectSlug)}`,
      })),
    },
    breadcrumb: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Focli", item: `${SITE_ORIGIN}/` },
        { "@type": "ListItem", position: 2, name: "Assuntos do ENEM", item: url },
      ],
    },
  };
}

export function assuntoSubjectStructuredData(data: AssuntoSubjectPageData) {
  const path = assuntoSubjectPath(data.subject.subjectSlug);
  const url = `${SITE_ORIGIN}${path}`;
  const allTopics = data.clusters.flatMap((cluster) => cluster.topics);
  return {
    collection: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${data.subject.subject} no ENEM: ${data.subject.count} assuntos para revisar`,
      description: data.subject.summary,
      url,
      inLanguage: "pt-BR",
      about: { "@type": "Thing", name: `${data.subject.subject} no ENEM` },
      isPartOf: { "@type": "WebSite", name: "Focli", url: SITE_ORIGIN },
    },
    itemList: {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `Assuntos de ${data.subject.subject} no ENEM`,
      numberOfItems: allTopics.length,
      itemListElement: allTopics.map((topic, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: topic.name,
        url: `${SITE_ORIGIN}${assuntoPath(topic.slug)}`,
      })),
    },
    breadcrumb: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Focli", item: `${SITE_ORIGIN}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "Assuntos do ENEM",
          item: `${SITE_ORIGIN}/assuntos`,
        },
        { "@type": "ListItem", position: 3, name: data.subject.subject, item: url },
      ],
    },
  };
}

export function assuntoStructuredData(topic: AssuntoPageData) {
  const url = `${SITE_ORIGIN}${assuntoPath(topic.slug)}`;
  const subjectUrl = `${SITE_ORIGIN}${assuntoSubjectPath(topic.subjectSlug)}`;
  return {
    article: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: topic.h1,
      description: topic.description,
      inLanguage: "pt-BR",
      articleSection: topic.subject,
      keywords: [topic.name, topic.subject, topic.area, topic.eixo, "ENEM"],
      author: { "@type": "Organization", name: "Equipe Focli", url: SITE_ORIGIN },
      publisher: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
      mainEntityOfPage: url,
      datePublished: topic.datePublished,
      dateModified: topic.dateModified,
    },
    learningResource: {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: topic.h1,
      description: topic.description,
      url,
      inLanguage: "pt-BR",
      learningResourceType: "Resumo e guia de estudo",
      educationalLevel: "Ensino Médio / ENEM",
      educationalUse: "Revisão e preparação para o ENEM",
      teaches: topic.competency,
      about: [
        { "@type": "Thing", name: topic.name },
        { "@type": "Thing", name: topic.subject },
        { "@type": "Thing", name: topic.eixo },
      ],
      provider: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
    },
    breadcrumb: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Focli", item: `${SITE_ORIGIN}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "Assuntos do ENEM",
          item: `${SITE_ORIGIN}/assuntos`,
        },
        { "@type": "ListItem", position: 3, name: topic.subject, item: subjectUrl },
        { "@type": "ListItem", position: 4, name: topic.name, item: url },
      ],
    },
    faq: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: topic.faq.map(([question, answer]) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: {
          "@type": "Answer",
          text: answer,
        },
      })),
    },
  };
}
