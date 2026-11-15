import publicQuestions from "./public-catalog.json";
import feedbackIds from "./option-feedback-index.json";

export const AREAS = [
  "Matemática",
  "Linguagens",
  "Ciências da Natureza",
  "Ciências Humanas",
] as const;
export type Area = (typeof AREAS)[number];

export const APPLICATIONS = ["Regular", "Digital", "PPL", "2ª aplicação"] as const;
export type Application = (typeof APPLICATIONS)[number];

export const SUBJECTS: Record<Area, readonly string[]> = {
  Matemática: ["Matemática"],
  Linguagens: ["Português", "Literatura", "Artes", "Educação Física", "Inglês", "Espanhol"],
  "Ciências da Natureza": ["Biologia", "Física", "Química"],
  "Ciências Humanas": ["História", "Geografia", "Filosofia", "Sociologia"],
};

export interface Question {
  id: string;
  title: string;
  area: Area;
  subject?: string;
  topic?: string;
  applications: readonly Application[];
  year: number;
  day: 1 | 2;
  booklet: string;
  number: number;
  passage?: string;
  prompt?: string;
  page?: number;
  note?: string;
  options: readonly [string, string, string, string, string];
  answer: 0 | 1 | 2 | 3 | 4;
  explanation: readonly string[];
  hasExplanation?: boolean;
  exam: string;
  key: string;
}

const reviewedIds = new Set(feedbackIds);
export const REVIEWED_OPTION_COUNT = reviewedIds.size;

export function hasReviewedExplanation(question: Question) {
  return (
    reviewedIds.has(question.id) ||
    Boolean(question.hasExplanation) ||
    question.explanation.length > 0
  );
}

export const QUESTIONS = publicQuestions as unknown as readonly Question[];
export const QUESTIONS_BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));
const missionIds = [
  "2024-regular-d2-cd7-140",
  "2022-digital-d2-cd5-136",
  "2024-ppl-d1-cd2-49",
  "2020-reaplicacao-d2-cd7-91",
  "2024-regular-d1-cd4-7",
];
export const DAILY_MISSION = missionIds.map((id) => {
  const question = QUESTIONS_BY_ID.get(id);
  if (!question) throw new Error("Questão da missão ausente: " + id);
  return question;
});

export function origin(question: Question) {
  return `ENEM ${question.year} · ${question.applications.join(" / ")} · ${question.day}º dia · ${question.booklet} · Q${question.number}`;
}

function normalized(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export type Filters = {
  query: string;
  area: string;
  subject: string;
  year: string;
  application: string;
  commented?: boolean;
};

// Build text only when a search is made, not while loading every study route.
const searchIndex = new Map<string, string>();
function searchText(question: Question) {
  let text = searchIndex.get(question.id);
  if (text === undefined) {
    text = normalized(
      [
        question.title,
        question.area,
        question.subject,
        question.topic,
        question.passage,
        question.prompt,
        origin(question),
      ].join(" "),
    );
    searchIndex.set(question.id, text);
  }
  return text;
}

export function filterQuestions(filters: Filters, questions = QUESTIONS) {
  const query = normalized(filters.query);
  return questions.filter((question) => {
    if (filters.commented && !hasReviewedExplanation(question)) return false;
    if (filters.area && question.area !== filters.area) return false;
    if (filters.subject && question.subject !== filters.subject) return false;
    if (filters.year && String(question.year) !== filters.year) return false;
    if (filters.application && !question.applications.some((app) => app === filters.application))
      return false;
    return !query || searchText(question).includes(query);
  });
}
