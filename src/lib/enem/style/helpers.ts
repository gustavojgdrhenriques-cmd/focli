import type { Area, Question } from "../catalog";

export const STYLE_YEAR = 2026;
export const STYLE_APPLICATION = "Estilo ENEM" as const;

export const STYLE_SUBJECT_QUOTAS = {
  Matemática: 715,
  Português: 715,
  Literatura: 714,
  Artes: 714,
  "Educação Física": 714,
  Inglês: 714,
  Espanhol: 714,
  Biologia: 715,
  Física: 714,
  Química: 714,
  História: 715,
  Geografia: 714,
  Filosofia: 714,
  Sociologia: 714,
} as const;

export type StyleSubject = keyof typeof STYLE_SUBJECT_QUOTAS;

export type Rng = () => number;

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(items: readonly T[], index: number): T {
  return items[((index % items.length) + items.length) % items.length]!;
}

export function fmtInt(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "−" : "";
  return (
    sign +
    Math.abs(rounded)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  );
}

export function fmtDec(value: number, decimals = 1): string {
  const fixed = value.toFixed(decimals);
  const [whole = "0", frac] = fixed.split(".");
  const sign = whole.startsWith("-") ? "−" : "";
  const digits = whole.replace("-", "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return frac ? `${sign}${digits},${frac}` : `${sign}${digits}`;
}

export function fmtMoney(value: number): string {
  return `R$ ${fmtDec(value, 2)}`;
}

export function shuffleOptions(
  correct: string,
  distractors: readonly string[],
  rng: Rng,
): { options: readonly [string, string, string, string, string]; answer: 0 | 1 | 2 | 3 | 4 } {
  const unique = new Set<string>([correct]);
  const pool: string[] = [correct];
  for (const item of distractors) {
    if (!unique.has(item)) {
      unique.add(item);
      pool.push(item);
    }
    if (pool.length === 5) break;
  }
  if (pool.length !== 5) {
    throw new Error(`Alternativas insuficientes para: ${correct}`);
  }
  const indices = [0, 1, 2, 3, 4];
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indices[i]!;
    indices[i] = indices[j]!;
    indices[j] = tmp;
  }
  const ordered = indices.map((idx) => pool[idx]!) as [string, string, string, string, string];
  const answer = indices.indexOf(0) as 0 | 1 | 2 | 3 | 4;
  return { options: ordered, answer };
}

export function makeUniqueNumericDistractors(
  correctValue: number,
  candidates: readonly number[],
  format: (n: number) => string,
  stepFallback: number,
): [string, string, string, string] {
  const correctLabel = format(correctValue);
  const seen = new Set<string>([correctLabel]);
  const out: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate) || candidate <= 0) continue;
    const label = format(candidate);
    if (!seen.has(label)) {
      seen.add(label);
      out.push(label);
    }
    if (out.length === 4) return out as [string, string, string, string];
  }
  for (let k = 1; out.length < 4 && k <= 40; k += 1) {
    const delta = stepFallback * k;
    for (const next of [correctValue + delta, correctValue - delta]) {
      if (next <= 0) continue;
      const label = format(next);
      if (!seen.has(label)) {
        seen.add(label);
        out.push(label);
      }
      if (out.length === 4) return out as [string, string, string, string];
    }
  }
  throw new Error(`Não foi possível gerar 4 distratores numéricos para ${correctLabel}`);
}

export type QuestionDraft = {
  title: string;
  topic: string;
  passage?: string;
  prompt: string;
  note?: string;
  correct: string;
  distractors: readonly string[];
  explanation: readonly string[];
};

export function finalizeStyleQuestions(
  drafts: readonly QuestionDraft[],
  meta: {
    prefix: string;
    area: Area;
    subject: StyleSubject;
    day: 1 | 2;
    booklet: string;
    seed: number;
  },
  includeExplanations: boolean,
): Question[] {
  const expected = STYLE_SUBJECT_QUOTAS[meta.subject];
  if (drafts.length !== expected) {
    throw new Error(
      `Quantidade inesperada para ${meta.subject}: esperado ${expected}, obtido ${drafts.length}`,
    );
  }
  const rng = createRng(meta.seed);
  return drafts.map((draft, index) => {
    const number = index + 1;
    const { options, answer } = shuffleOptions(draft.correct, draft.distractors, rng);
    return {
      id: `estilo-enem-${meta.prefix}-${String(number).padStart(4, "0")}`,
      title: draft.title,
      area: meta.area,
      subject: meta.subject,
      topic: draft.topic,
      applications: [STYLE_APPLICATION],
      year: STYLE_YEAR,
      day: meta.day,
      booklet: meta.booklet,
      number,
      ...(draft.passage ? { passage: draft.passage } : {}),
      prompt: draft.prompt,
      ...(draft.note ? { note: draft.note } : {}),
      options,
      answer,
      explanation: includeExplanations ? draft.explanation : [],
      hasExplanation: true,
      exam: "",
      key: "",
    };
  });
}

export type ConceptualTheme = {
  topic: string;
  concept: string;
  shortTitle: string;
  definition: string;
  mechanism: string;
  exampleCase: string;
  realImpact: string;
  contrastingConcept: string;
  passage?: string;
  passageSource?: string;
  distractors: readonly [string, string, string, string, string, string];
  keyDetail: string;
};

type FrameSpec = {
  id: string;
  build: (
    theme: ConceptualTheme,
    setting: string,
    index: number,
  ) => {
    title: string;
    passage?: string;
    prompt: string;
    correct: string;
    distractors: readonly string[];
    explanation: readonly string[];
  };
};

const CONCEPTUAL_FRAMES: readonly FrameSpec[] = [
  {
    id: "conceito-central",
    build: (t, setting) => ({
      title: `${t.shortTitle} · identificação em contexto`,
      ...(t.passage ? { passage: t.passage } : {}),
      prompt: `${t.exampleCase} ${setting} qual elemento explica corretamente o processo relacionado a ${t.concept}?`,
      correct: t.mechanism,
      distractors: [t.distractors[0], t.distractors[1], t.distractors[2], t.distractors[3]],
      explanation: [
        `O caso apresentado refere-se diretamente a ${t.concept}: ${t.definition}.`,
        `${t.mechanism} ${t.keyDetail}`,
      ],
    }),
  },
  {
    id: "impacto-consequencia",
    build: (t, setting) => ({
      title: `${t.shortTitle} · consequências e desdobramentos`,
      ...(t.passage ? { passage: t.passage } : {}),
      prompt: `${setting} ao analisar situações ligadas a ${t.concept}, observa-se que ${t.definition.toLowerCase()}. Qual desdobramento corresponde de forma coerente a esse processo?`,
      correct: t.realImpact,
      distractors: [t.distractors[1], t.distractors[2], t.distractors[4], t.distractors[5]],
      explanation: [
        `Na matriz do ENEM, ${t.concept} é avaliado pelos seus efeitos práticos: ${t.realImpact}`,
        `${t.keyDetail}`,
      ],
    }),
  },
  {
    id: "distincao-analitica",
    build: (t, setting) => ({
      title: `${t.shortTitle} · análise e diferenciação`,
      ...(t.passage ? { passage: t.passage } : {}),
      prompt: `${setting} ${t.concept} costuma ser confundido com ${t.contrastingConcept}. Qual afirmação caracteriza com precisão ${t.concept}?`,
      correct: `${t.definition.charAt(0).toUpperCase()}${t.definition.slice(1)}.`,
      distractors: [t.distractors[0], t.distractors[3], t.distractors[4], t.distractors[5]],
      explanation: [
        `Diferentemente de ${t.contrastingConcept}, ${t.concept} define-se assim: ${t.definition}.`,
        `Na prática, isso se manifesta porque ${t.mechanism.charAt(0).toLowerCase()}${t.mechanism.slice(1)}`,
      ],
    }),
  },
  {
    id: "aplicacao-situacao",
    build: (t, setting) => ({
      title: `${t.shortTitle} · leitura de situação-problema`,
      ...(t.passage ? { passage: t.passage } : {}),
      prompt: `${t.exampleCase} ${setting} com base nos fundamentos de ${t.topic}, qual interpretação é compatível com a situação apresentada?`,
      correct: `${t.keyDetail}`,
      distractors: [t.distractors[0], t.distractors[2], t.distractors[3], t.distractors[5]],
      explanation: [
        `A situação exemplifica ${t.concept} dentro do eixo de ${t.topic}.`,
        `${t.keyDetail} Além disso, ${t.realImpact.charAt(0).toLowerCase()}${t.realImpact.slice(1)}`,
      ],
    }),
  },
  {
    id: "sintese-interdisciplinar",
    build: (t, setting) => ({
      title: `${t.shortTitle} · síntese no estilo ENEM`,
      ...(t.passage ? { passage: t.passage } : {}),
      prompt: `Um estudo sobre ${t.topic} destaca o papel de ${t.concept}. ${t.exampleCase} ${setting} que conclusão sintetiza corretamente esse fenômeno?`,
      correct: t.mechanism,
      distractors: [t.distractors[1], t.distractors[3], t.distractors[4], t.distractors[0]],
      explanation: [
        `A conclusão correta relaciona o contexto ao núcleo conceitual de ${t.concept}: ${t.definition}.`,
        `${t.mechanism}`,
      ],
    }),
  },
  {
    id: "avaliacao-critica",
    build: (t, setting) => ({
      title: `${t.shortTitle} · avaliação crítica`,
      ...(t.passage ? { passage: t.passage } : {}),
      prompt: `${setting} diante de um cenário envolvendo ${t.topic}, qual avaliação fundamenta-se de modo adequado nos princípios de ${t.concept} sem confundi-lo com ${t.contrastingConcept}?`,
      correct: t.realImpact,
      distractors: [t.distractors[2], t.distractors[3], t.distractors[4], t.distractors[5]],
      explanation: [
        `Uma avaliação coerente com ${t.concept} reconhece que ${t.realImpact.charAt(0).toLowerCase()}${t.realImpact.slice(1)}`,
        `${t.keyDetail}`,
      ],
    }),
  },
];

export function buildConceptualDrafts(
  themes: readonly ConceptualTheme[],
  settings: readonly string[],
  targetCount: number,
): QuestionDraft[] {
  const totalCombos = themes.length * CONCEPTUAL_FRAMES.length * settings.length;
  if (totalCombos < targetCount) {
    throw new Error(
      `Combinações insuficientes: disponíveis ${totalCombos}, necessárias ${targetCount}.`,
    );
  }
  const drafts: QuestionDraft[] = [];
  const usedPrompts = new Set<string>();
  for (let i = 0; i < totalCombos && drafts.length < targetCount; i += 1) {
    const themeIdx = i % themes.length;
    const rem = Math.floor(i / themes.length);
    const frameIdx = rem % CONCEPTUAL_FRAMES.length;
    const settingIdx = Math.floor(rem / CONCEPTUAL_FRAMES.length) % settings.length;
    const theme = themes[themeIdx]!;
    const frame = CONCEPTUAL_FRAMES[frameIdx]!;
    const setting = settings[settingIdx]!;
    const built = frame.build(theme, setting, i);
    const key = `${built.passage ?? ""}||${built.prompt}`;
    if (!usedPrompts.has(key)) {
      usedPrompts.add(key);
      drafts.push({
        title: built.title,
        topic: theme.topic,
        ...(built.passage ? { passage: built.passage } : {}),
        prompt: built.prompt,
        correct: built.correct,
        distractors: built.distractors,
        explanation: built.explanation,
      });
    }
  }
  if (drafts.length !== targetCount) {
    throw new Error(
      `Combinações únicas insuficientes para gerar ${targetCount} questões (obtidas ${drafts.length}).`,
    );
  }
  return drafts;
}
