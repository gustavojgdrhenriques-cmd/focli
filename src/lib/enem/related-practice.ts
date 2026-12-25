import type { Question } from "./catalog";
import externalPractice from "./related-external.json";

const COMMON_WORDS = new Set([
  "questao",
  "sobre",
  "entre",
  "como",
  "qual",
  "para",
  "esta",
  "este",
  "essa",
  "esse",
  "pela",
  "pelo",
  "nessa",
  "desse",
  "desta",
  "matematica",
  "linguagens",
  "ciencias",
  "natureza",
  "humanas",
]);

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function terms(value: string) {
  return new Set(
    normalize(value)
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3 && !COMMON_WORDS.has(word))
      .map((word) => word.replace(/gens$/, "gem")),
  );
}

function overlap(left: ReadonlySet<string>, right: ReadonlySet<string>) {
  return [...left].filter((word) => right.has(word)).length;
}

const termsCache = new WeakMap<readonly Question[], Map<string, Set<string>>>();

function getQuestionTerms(questions: readonly Question[]) {
  let cached = termsCache.get(questions);
  if (!cached) {
    cached = new Map(questions.map((item) => [item.id, terms([item.title, item.topic].join(" "))]));
    termsCache.set(questions, cached);
  }
  return cached;
}

export function relatedPractice(question: Question, questions: readonly Question[]) {
  const questionTerms = getQuestionTerms(questions);
  const focus = terms([question.title, question.topic].join(" "));
  const context =
    " " +
    normalize([question.title, question.topic, question.prompt, question.passage].join(" "))
      .replace(/[^a-z0-9]+/g, " ")
      .trim() +
    " ";
  const similar = questions
    .filter((candidate) => candidate.id !== question.id && candidate.area === question.area)
    .map((candidate) => {
      const sameTopic = Boolean(
        question.topic &&
        candidate.topic &&
        normalize(question.topic) === normalize(candidate.topic),
      );
      const sameSubject = Boolean(question.subject && candidate.subject === question.subject);
      const hits = overlap(focus, questionTerms.get(candidate.id) ?? new Set());
      return {
        candidate,
        score:
          Number(sameTopic) * 12 +
          Number(sameSubject) * 5 +
          Math.min(hits, 4) * 3 +
          Number(Boolean(candidate.prompt)) * 2,
        match: sameTopic || hits > 0 ? "Por assunto" : sameSubject ? "Mesma matéria" : "Mesma área",
      };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);

  const ranked = externalPractice
    .filter((item) => item.area === question.area)
    .map((item) => {
      const hits = item.keywords.filter((word) =>
        context.includes(" " + normalize(word) + " "),
      ).length;
      const sameSubject = item.subject === question.subject;
      return {
        item,
        score: hits * 3 + Number(sameSubject) * 5,
        match:
          hits > 0 && sameSubject ? "Por assunto" : sameSubject ? "Mesma matéria" : "Mesma área",
      };
    })
    .sort((left, right) => right.score - left.score);

  return {
    questions: similar,
    external: [
      ranked.find(({ item }) => item.kind === "concurso"),
      ranked.find(({ item }) => item.kind !== "concurso"),
    ].filter((item) => item !== undefined),
  };
}
