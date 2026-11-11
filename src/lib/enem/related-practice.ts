import { QUESTIONS, type Question } from "./catalog";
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
  "enem",
  "regular",
  "digital",
  "reaplicacao",
  "caderno",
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
      .filter((word) => word.length > 3 && !/^\d+$/.test(word) && !COMMON_WORDS.has(word))
      .map((word) => word.replace(/gens$/, "gem")),
  );
}

function overlap(left: ReadonlySet<string>, right: ReadonlySet<string>) {
  return [...left].filter((word) => right.has(word)).length;
}

const questionTerms = new Map<string, ReadonlySet<string>>();

function getQuestionTerms(question: Question) {
  const cached = questionTerms.get(question.id);
  if (cached) return cached;
  const tokens = terms([question.title, question.topic].join(" "));
  questionTerms.set(question.id, tokens);
  return tokens;
}

function normalizePhrase(value: string) {
  return (
    " " +
    normalize(value)
      .replace(/[^a-z0-9]+/g, " ")
      .trim() +
    " "
  );
}

export function relatedPractice(question: Question) {
  const focus = terms([question.title, question.topic].join(" "));
  const topic = question.topic ? normalize(question.topic) : "";
  const context = normalizePhrase(
    [question.title, question.topic, question.prompt, question.passage].join(" "),
  );
  const similar = QUESTIONS.filter(
    (candidate) => candidate.id !== question.id && candidate.area === question.area,
  )
    .map((candidate) => {
      const sameTopic = Boolean(topic && candidate.topic && topic === normalize(candidate.topic));
      const sameSubject = Boolean(question.subject && candidate.subject === question.subject);
      const hits = overlap(focus, getQuestionTerms(candidate));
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
      const hits = item.keywords.filter((word) => context.includes(normalizePhrase(word))).length;
      const sameSubject = item.subject === question.subject;
      return {
        item,
        sameSubject,
        score: hits,
        match:
          hits > 0 && sameSubject ? "Por assunto" : sameSubject ? "Mesma matéria" : "Mesma área",
      };
    })
    .sort(
      (left, right) =>
        Number(right.sameSubject) - Number(left.sameSubject) || right.score - left.score,
    );
  const subjectMatches = ranked.filter(({ sameSubject }) => sameSubject);
  const pool = subjectMatches.length >= 2 ? subjectMatches : ranked;
  const picks = [
    pool.find(({ item }) => item.kind === "concurso"),
    pool.find(({ item }) => item.kind !== "concurso"),
  ].filter((item) => item !== undefined);
  const exactSubject = subjectMatches[0];
  const external =
    subjectMatches.length === 1 && exactSubject
      ? [exactSubject, ...picks.filter((pick) => pick !== exactSubject)]
      : picks.length >= 2
        ? picks
        : pool.slice(0, 2);

  return { questions: similar, external };
}
