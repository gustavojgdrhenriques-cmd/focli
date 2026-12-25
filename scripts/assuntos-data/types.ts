import type { Area } from "../../src/lib/enem/catalog";

export const ASSUNTOS_DATE = "2026-12-25";

export const ASSUNTOS_SUBJECT_QUOTAS = {
  Matemática: 72,
  Português: 72,
  Biologia: 72,
  Física: 72,
  Química: 72,
  História: 72,
  Geografia: 71,
  Filosofia: 71,
  Sociologia: 71,
  Literatura: 71,
  Artes: 71,
  "Educação Física": 71,
  Inglês: 71,
  Espanhol: 71,
} as const;

export type AssuntoSubject = keyof typeof ASSUNTOS_SUBJECT_QUOTAS;

export type TopicEntry = readonly [name: string, focus: string, keyRule: string, trap: string];

export type TopicCluster = {
  eixo: string;
  competency: string;
  enemPattern: string;
  topics: readonly TopicEntry[];
};

export type SubjectCurriculum = {
  area: Area;
  subject: AssuntoSubject;
  subjectSlug: string;
  day: 1 | 2;
  summary: string;
  clusters: readonly TopicCluster[];
};

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
