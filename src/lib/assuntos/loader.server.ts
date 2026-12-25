import type { Area } from "@/lib/enem/catalog";
import type { SitemapEntry } from "@/lib/sitemap";
import rawRecords from "./records.server.json";
import {
  buildAssuntoDescription,
  buildAssuntoFaq,
  buildAssuntoTitle,
  renderAssuntoBody,
  type AssuntoRelatedRef,
  type AssuntoTopicSeed,
} from "./render";
import {
  assuntoPath,
  assuntoSubjectPath,
  type AssuntoHubData,
  type AssuntoPageData,
  type AssuntoSubjectClusterGroup,
  type AssuntoSubjectPageData,
  type AssuntoSubjectSummary,
  type AssuntoTopicSummary,
  type RawAssuntosServerRecords,
} from "./types";

const records = rawRecords as unknown as RawAssuntosServerRecords;

const PAGE_SIZE = 48;

const SUBJECT_SUMMARIES: readonly AssuntoSubjectSummary[] = records.subjects.map((subject) => ({
  area: subject.area,
  subject: subject.subject,
  subjectSlug: subject.subjectSlug,
  day: subject.day,
  summary: subject.summary,
  count: subject.count,
}));

const SUBJECT_INDEX_BY_SLUG = new Map<string, number>(
  records.subjects.map((subject, index) => [subject.subjectSlug, index]),
);

const TOPIC_INDEX_BY_SLUG = new Map<string, number>(
  records.topics.map((tuple, index) => [tuple[0], index]),
);

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function toTopicSummary(index: number): AssuntoTopicSummary {
  const tuple = records.topics[index];
  if (!tuple) throw new Error(`Invalid assunto index: ${index}`);
  const [slug, name, subjectIdx, clusterIdx, focus] = tuple;
  const subject = records.subjects[subjectIdx];
  const cluster = subject?.clusters[clusterIdx];
  if (!subject || !cluster) throw new Error(`Corrupt assunto metadata at ${index}`);
  return {
    slug,
    name,
    subject: subject.subject,
    subjectSlug: subject.subjectSlug,
    area: subject.area,
    day: subject.day,
    eixo: cluster.eixo,
    description: buildAssuntoDescription(name, subject.subject, subject.day, focus),
  };
}

export function loadAssuntosHub(filters?: {
  area?: Area | undefined;
  materia?: string | undefined;
  q?: string | undefined;
  pagina?: number | undefined;
}): AssuntoHubData {
  const area = filters?.area;
  const materia = filters?.materia;
  const qNorm = filters?.q ? normalizeSearch(filters.q) : "";

  const matchedIndices: number[] = [];
  for (let i = 0; i < records.topics.length; i += 1) {
    const tuple = records.topics[i]!;
    const subject = records.subjects[tuple[2]]!;
    if (area && subject.area !== area) continue;
    if (materia && subject.subjectSlug !== materia) continue;
    if (qNorm) {
      const cluster = subject.clusters[tuple[3]]!;
      const haystack = normalizeSearch(
        `${tuple[1]} ${subject.subject} ${cluster.eixo} ${tuple[4]}`,
      );
      if (!haystack.includes(qNorm)) continue;
    }
    matchedIndices.push(i);
  }

  const totalPages = Math.max(1, Math.ceil(matchedIndices.length / PAGE_SIZE));
  const requestedPage = filters?.pagina ?? 1;
  const page = Math.min(Math.max(1, Math.trunc(requestedPage)), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const slice = matchedIndices.slice(start, start + PAGE_SIZE).map(toTopicSummary);

  return {
    datePublished: records.datePublished,
    dateModified: records.dateModified,
    totalTopics: records.topics.length,
    filteredTotal: matchedIndices.length,
    page,
    totalPages,
    subjects: [...SUBJECT_SUMMARIES],
    topics: slice,
  };
}

export function loadAssuntoSubject(subjectSlug: string): AssuntoSubjectPageData | null {
  const subjectIdx = SUBJECT_INDEX_BY_SLUG.get(subjectSlug);
  if (subjectIdx === undefined) return null;
  const rawSubject = records.subjects[subjectIdx];
  const summary = SUBJECT_SUMMARIES[subjectIdx];
  if (!rawSubject || !summary) return null;

  const groups: AssuntoSubjectClusterGroup[] = rawSubject.clusters.map((cluster) => ({
    eixo: cluster.eixo,
    competency: cluster.competency,
    enemPattern: cluster.enemPattern,
    topics: [],
  }));

  for (let i = 0; i < records.topics.length; i += 1) {
    const tuple = records.topics[i]!;
    if (tuple[2] !== subjectIdx) continue;
    const group = groups[tuple[3]];
    if (group) group.topics.push(toTopicSummary(i));
  }

  return {
    datePublished: records.datePublished,
    dateModified: records.dateModified,
    subject: summary,
    clusters: groups,
    otherSubjects: SUBJECT_SUMMARIES.filter((item) => item.subjectSlug !== subjectSlug),
  };
}

export function loadAssuntoPage(slug: string): AssuntoPageData | null {
  const index = TOPIC_INDEX_BY_SLUG.get(slug);
  if (index === undefined) return null;
  const tuple = records.topics[index];
  if (!tuple) return null;
  const [topicSlug, name, subjectIdx, clusterIdx, focus, keyRule, trap, relatedIndices] = tuple;
  const subject = records.subjects[subjectIdx];
  const cluster = subject?.clusters[clusterIdx];
  if (!subject || !cluster) return null;

  const seed: AssuntoTopicSeed = {
    slug: topicSlug,
    name,
    subject: subject.subject,
    subjectSlug: subject.subjectSlug,
    area: subject.area,
    day: subject.day,
    eixo: cluster.eixo,
    competency: cluster.competency,
    enemPattern: cluster.enemPattern,
    focus,
    keyRule,
    trap,
  };

  const related: AssuntoRelatedRef[] = relatedIndices.map((relIdx) => {
    const relTuple = records.topics[relIdx];
    const relSubject = relTuple ? records.subjects[relTuple[2]] : undefined;
    const relCluster = relTuple && relSubject ? relSubject.clusters[relTuple[3]] : undefined;
    if (!relTuple || !relCluster) throw new Error(`Invalid related topic index ${relIdx}`);
    return { slug: relTuple[0], name: relTuple[1], eixo: relCluster.eixo };
  });

  return {
    slug: topicSlug,
    name,
    title: buildAssuntoTitle(name),
    description: buildAssuntoDescription(name, subject.subject, subject.day, focus),
    h1: `${name} no ENEM: resumo, como cai e como resolver`,
    subject: subject.subject,
    subjectSlug: subject.subjectSlug,
    area: subject.area,
    day: subject.day,
    eixo: cluster.eixo,
    competency: cluster.competency,
    datePublished: records.datePublished,
    dateModified: records.dateModified,
    body: renderAssuntoBody(seed, related),
    faq: buildAssuntoFaq(seed),
    related,
  };
}

export function assuntosSitemapEntries(): SitemapEntry[] {
  const lastmod = records.dateModified;
  const subjectEntries: SitemapEntry[] = records.subjects.map((subject) => ({
    path: assuntoSubjectPath(subject.subjectSlug),
    lastmod,
  }));
  const topicEntries: SitemapEntry[] = records.topics.map((tuple) => ({
    path: assuntoPath(tuple[0]),
    lastmod,
  }));
  return [...subjectEntries, ...topicEntries];
}

export function totalAssuntosCount(): number {
  return records.topics.length;
}
