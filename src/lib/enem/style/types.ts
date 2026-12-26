import type { Area, Question } from "../catalog";

export type StyleSeed = {
  id: string;
  title: string;
  area: Area;
  subject: string;
  topic: string;
  day: 1 | 2;
  passage?: string;
  prompt: string;
  options: readonly [string, string, string, string, string];
  answer: 0 | 1 | 2 | 3 | 4;
  explanation: readonly string[];
};

function isOrderedQuantitative(options: readonly string[]): boolean {
  return options.every((opt) =>
    /^(R\$\s*)?[\d.,]+(\s*(%|m²|m|km|L|g|mL|min|MJ))?$/.test(opt.trim()),
  );
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// Deterministically place the correct answer at targetSlot for non-quantitative items
// so answer keys distribute evenly across A-E without scrambling ordered numeric options.
function balanceOptionSlot(
  seed: StyleSeed,
  targetSlot: 0 | 1 | 2 | 3 | 4,
): { options: readonly [string, string, string, string, string]; answer: 0 | 1 | 2 | 3 | 4 } {
  if (isOrderedQuantitative(seed.options)) {
    return { options: seed.options, answer: seed.answer };
  }
  const correct = seed.options[seed.answer];
  const distractors = seed.options.filter((_, idx) => idx !== seed.answer);
  // Deterministic shuffle of distractors
  const h = stableHash(seed.id);
  const rotated = distractors.map((_, i) => distractors[(i + (h % 4)) % 4]!);
  const placed: string[] = [];
  let d = 0;
  for (let slot = 0; slot < 5; slot += 1) {
    if (slot === targetSlot) placed.push(correct);
    else placed.push(rotated[d++]!);
  }
  return {
    options: [placed[0]!, placed[1]!, placed[2]!, placed[3]!, placed[4]!],
    answer: targetSlot,
  };
}

export function materializeStyleQuestions(
  seeds: readonly StyleSeed[],
  includeExplanations: boolean,
): Question[] {
  const subjectCounters = new Map<string, number>();
  return seeds.map((seed, index) => {
    const seq = subjectCounters.get(seed.subject) ?? 0;
    subjectCounters.set(seed.subject, seq + 1);
    const targetSlot = (seq % 5) as 0 | 1 | 2 | 3 | 4;
    const { options, answer } = balanceOptionSlot(seed, targetSlot);
    return {
      id: seed.id,
      title: seed.title,
      area: seed.area,
      subject: seed.subject,
      topic: seed.topic,
      applications: ["Estilo ENEM"] as const,
      // Style items are original practice questions, never official exam editions.
      year: 0,
      day: seed.day,
      booklet: "Questão inédita",
      number: index + 1,
      ...(seed.passage ? { passage: seed.passage } : {}),
      prompt: seed.prompt,
      options,
      answer,
      explanation: includeExplanations ? seed.explanation : [],
      hasExplanation: seed.explanation.length > 0,
      exam: "",
      key: "",
    };
  });
}
