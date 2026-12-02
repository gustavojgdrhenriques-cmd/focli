import publicQuestions from "./public-catalog.json";
import {
  hasReviewedExplanation,
  origin,
  type Filters,
  type PublicQuestion,
  type Question,
} from "./catalog";
import { missionForDay } from "./mission";
import { relatedPractice } from "./related-practice";
import { buildStudyMaterialPractice } from "./study-material-practice";
import { quotaAllows, readQuotaIds, writeQuotaCookie } from "./guest-quota";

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

function normalized(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

const searchIndex = new Map(
  QUESTIONS.map((question) => [
    question.id,
    normalized(
      [
        question.title,
        question.area,
        question.subject,
        question.topic,
        question.passage,
        question.prompt,
        origin(question),
      ].join(" "),
    ),
  ]),
);

export function filterQuestions(filters: Filters, questions = QUESTIONS) {
  const query = normalized(filters.query);
  return questions.filter((question) => {
    if (filters.commented && !hasReviewedExplanation(question)) return false;
    if (filters.area && question.area !== filters.area) return false;
    if (filters.subject && question.subject !== filters.subject) return false;
    if (filters.year && String(question.year) !== filters.year) return false;
    if (filters.application && !question.applications.some((app) => app === filters.application))
      return false;
    return !query || Boolean(searchIndex.get(question.id)?.includes(query));
  });
}

export const CATALOG_YEARS = [...new Set(QUESTIONS.map((question) => question.year))].sort(
  (left, right) => right - left,
);
export const CATALOG_SIZE = QUESTIONS.length;

export function toPublic(question: Question): PublicQuestion {
  const { answer: _answer, ...rest } = question;
  return rest;
}

export type ListInput = {
  area?: string | undefined;
  year?: string | undefined;
  subject?: string | undefined;
  query?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
  day?: string | undefined;
  commented?: boolean | undefined;
  application?: string | undefined;
  promptOnly?: boolean | undefined;
  ids?: string[] | undefined;
  answeredIds?: string[] | undefined;
  status?: "" | "new" | "answered" | undefined;
};

export function listQuestions(input: ListInput) {
  const page = Math.max(1, input.page ?? 1);
  const limit = Math.min(4000, Math.max(1, input.limit ?? 20));
  const allowed = input.ids ? new Set(input.ids) : null;
  const answered = new Set(input.answeredIds ?? []);
  const matched = filterQuestions({
    query: input.query ?? "",
    area: input.area ?? "",
    subject: input.subject ?? "",
    year: input.year ?? "",
    application: input.application ?? "",
    commented: input.commented ?? false,
  }).filter((question) => {
    if (allowed && !allowed.has(question.id)) return false;
    if (input.day && String(question.day) !== input.day) return false;
    if (input.promptOnly && !question.prompt) return false;
    const seen = answered.has(question.id);
    if (input.status === "new" && seen) return false;
    if (input.status === "answered" && !seen) return false;
    return true;
  });
  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(page, totalPages);
  return {
    items: matched.slice((current - 1) * limit, current * limit).map(toPublic),
    total,
    page: current,
    totalPages,
    catalogSize: CATALOG_SIZE,
    years: CATALOG_YEARS,
  };
}

export function missionQuestions(input: {
  questionId?: string | undefined;
  hasPlus: boolean;
  source: "account" | "browser";
  attempts: { questionId: string; at: string }[];
  now?: string | undefined;
}) {
  if (input.questionId) {
    const question = QUESTIONS_BY_ID.get(input.questionId);
    return { questions: question ? [toPublic(question)] : [] };
  }
  const mission = missionForDay(
    input.attempts.map((attempt) => ({
      questionId: attempt.questionId,
      selected: 0,
      correct: false,
      at: attempt.at,
    })),
    input.source,
    input.hasPlus,
    input.now ? new Date(input.now) : new Date(),
    QUESTIONS,
    DAILY_MISSION,
  );
  return { questions: mission.map(toPublic) };
}

export function relatedQuestions(questionId: string) {
  const question = QUESTIONS_BY_ID.get(questionId);
  if (!question) return { questions: [], external: [] };
  const related = relatedPractice(question, QUESTIONS);
  return {
    questions: related.questions.map((item) => ({ ...item, candidate: toPublic(item.candidate) })),
    external: related.external,
  };
}

export function studyPracticeMap() {
  return [
    ...buildStudyMaterialPractice((filters) => filterQuestions(filters).length).entries(),
  ].map(([url, practice]) => ({ url, ...practice }));
}

export function gradeGuestQuestion(
  questionId: string,
  selected: number,
  cookie: string | undefined,
  now = new Date(),
) {
  const question = QUESTIONS_BY_ID.get(questionId);
  if (!question || selected < 0 || selected > 4)
    return { error: "Questão indisponível.", code: "unknown_question" as const };
  const usedIds = readQuotaIds(cookie, now);
  if (!quotaAllows(usedIds, questionId))
    return {
      error: "Você atingiu o limite de cinco questões de hoje. Volte amanhã ou conheça o Plus.",
      code: "daily_limit" as const,
    };
  const quotaIds = usedIds.includes(questionId) ? usedIds : [...usedIds, questionId];
  return {
    questionId,
    selectedOption: selected,
    isCorrect: selected === question.answer,
    correctAnswer: question.answer,
    cookie: writeQuotaCookie(quotaIds, now),
  };
}
