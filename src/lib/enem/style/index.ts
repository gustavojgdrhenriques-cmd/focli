import type { Question } from "../catalog";
import { HUMANAS_STYLE_SEEDS } from "./humanas";
import { LINGUAGENS_EXT_STYLE_SEEDS } from "./linguagens-ext";
import { LINGUAGENS_PT_STYLE_SEEDS } from "./linguagens-pt";
import { MATEMATICA_STYLE_SEEDS } from "./matematica";
import { NATUREZA_STYLE_SEEDS } from "./natureza";
import { materializeStyleQuestions, type StyleSeed } from "./types";

export const STYLE_SUBJECT_QUOTAS = {
  Matemática: 10,
  Português: 10,
  Literatura: 10,
  Artes: 10,
  "Educação Física": 10,
  Inglês: 10,
  Espanhol: 10,
  Biologia: 10,
  Física: 10,
  Química: 10,
  História: 10,
  Geografia: 10,
  Filosofia: 10,
  Sociologia: 10,
} as const;

export const TOTAL_STYLE_QUESTIONS = 140;

const ALL_STYLE_SEEDS: readonly StyleSeed[] = [
  ...MATEMATICA_STYLE_SEEDS,
  ...LINGUAGENS_PT_STYLE_SEEDS,
  ...LINGUAGENS_EXT_STYLE_SEEDS,
  ...NATUREZA_STYLE_SEEDS,
  ...HUMANAS_STYLE_SEEDS,
];

export function buildStyleQuestions(includeExplanations: boolean): Question[] {
  return materializeStyleQuestions(ALL_STYLE_SEEDS, includeExplanations);
}

let cachedPublicStyleQuestions: readonly Question[] | null = null;

export function getPublicStyleQuestions(): readonly Question[] {
  if (!cachedPublicStyleQuestions) {
    cachedPublicStyleQuestions = buildStyleQuestions(false);
  }
  return cachedPublicStyleQuestions;
}
