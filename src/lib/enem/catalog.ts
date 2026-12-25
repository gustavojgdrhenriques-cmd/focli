import feedbackIds from "./option-feedback-index.json";

export const AREAS = [
  "Matemática",
  "Linguagens",
  "Ciências da Natureza",
  "Ciências Humanas",
] as const;
export type Area = (typeof AREAS)[number];

export const APPLICATIONS = ["Regular", "Digital", "PPL", "2ª aplicação", "Estilo ENEM"] as const;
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
export function hasReviewedExplanation(question: {
  id: string;
  hasExplanation?: boolean;
  explanation: readonly string[];
}) {
  return (
    reviewedIds.has(question.id) ||
    Boolean(question.hasExplanation) ||
    question.explanation.length > 0
  );
}

export type PublicQuestion = Omit<Question, "answer">;

export function isStyleQuestion(question: Pick<Question, "applications">): boolean {
  return question.applications.includes("Estilo ENEM");
}

export function origin(
  question: Pick<Question, "year" | "applications" | "day" | "booklet" | "number">,
) {
  if (isStyleQuestion(question)) {
    return `Questão inédita estilo ENEM · ${question.day}º dia`;
  }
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

export function filterQuestionList<T extends PublicQuestion>(
  filters: Filters,
  questions: readonly T[],
) {
  const query = normalized(filters.query);
  return questions.filter((question) => {
    if (filters.commented && !hasReviewedExplanation(question)) return false;
    if (filters.area && question.area !== filters.area) return false;
    if (filters.subject && question.subject !== filters.subject) return false;
    if (filters.year && (isStyleQuestion(question) || String(question.year) !== filters.year))
      return false;
    if (filters.application && !question.applications.some((app) => app === filters.application))
      return false;
    if (!query) return true;
    const haystack = normalized(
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
    return haystack.includes(query);
  });
}
