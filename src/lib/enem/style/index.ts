import type { Question } from "../catalog";
import { buildBiologiaStyleQuestions } from "./biologia";
import { buildFisicaStyleQuestions } from "./fisica";
import { STYLE_SUBJECT_QUOTAS } from "./helpers";
import { buildHumanasStyleQuestions } from "./humanas";
import { buildLinguagensStyleQuestions } from "./linguagens";
import { buildMatematicaStyleQuestions } from "./matematica";
import { buildQuimicaStyleQuestions } from "./quimica";

export { STYLE_SUBJECT_QUOTAS };
export const STYLE_QUESTION_TOTAL = 10_000;

export function buildStyleQuestions(includeExplanations: boolean): Question[] {
  const all = [
    ...buildMatematicaStyleQuestions(includeExplanations),
    ...buildLinguagensStyleQuestions(includeExplanations),
    ...buildBiologiaStyleQuestions(includeExplanations),
    ...buildFisicaStyleQuestions(includeExplanations),
    ...buildQuimicaStyleQuestions(includeExplanations),
    ...buildHumanasStyleQuestions(includeExplanations),
  ];
  if (all.length !== STYLE_QUESTION_TOTAL) {
    throw new Error(
      `Total inesperado de questões no estilo ENEM: esperado ${STYLE_QUESTION_TOTAL}, obtido ${all.length}`,
    );
  }
  return all;
}

let cachedPublic: readonly Question[] | null = null;

export function getPublicStyleQuestions(): readonly Question[] {
  if (!cachedPublic) {
    cachedPublic = buildStyleQuestions(false);
  }
  return cachedPublic;
}
