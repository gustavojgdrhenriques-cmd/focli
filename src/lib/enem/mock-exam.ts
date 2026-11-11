import { z } from "zod";
import type { Attempt } from "./attempts";
import { AREAS, QUESTIONS, QUESTIONS_BY_ID, SUBJECTS, type Area, type Question } from "./catalog";
import { practiceDay } from "./contracts";
import { MOCK_DIFFICULTY } from "./mock-difficulty";

export const MOCK_MAX_QUESTIONS = 180;
export const MOCK_DIFFICULTIES = ["mista", "facil", "media", "dificil"] as const;
export const MOCK_DIFFICULTY_LABELS = {
  mista: "Mista",
  facil: "Fácil",
  media: "Média",
  dificil: "Difícil",
} as const;
export const FOREIGN_LANGUAGES = ["Inglês", "Espanhol"] as const;

const configSchema = z.object({
  areas: z.array(z.enum(AREAS)).min(1).max(AREAS.length),
  subjects: z.array(z.string().min(1).max(40)).max(Object.values(SUBJECTS).flat().length),
  difficulty: z.enum(MOCK_DIFFICULTIES),
  count: z.number().int().min(1).max(MOCK_MAX_QUESTIONS),
  minutes: z.number().int().min(1).max(600).nullable(),
  hints: z.boolean(),
  foreignLanguage: z.enum(FOREIGN_LANGUAGES),
});

export type MockConfig = z.infer<typeof configSchema>;
export type MockLevel = MockConfig["difficulty"];
export type MockPractice = {
  source: "account" | "browser";
  hasPlus: boolean;
  attempts: readonly Attempt[];
};

export const DEFAULT_MOCK_CONFIG: MockConfig = {
  areas: [...AREAS],
  subjects: [],
  difficulty: "mista",
  count: 5,
  minutes: null,
  hints: false,
  foreignLanguage: "Inglês",
};

const choice = z.number().int().min(0).max(4);
const answerSchema = z
  .object({
    id: z.uuid(),
    questionId: z.string().min(1).max(160),
    selected: choice,
    answerIndex: choice.nullable(),
    correct: z.boolean(),
    at: z.iso.datetime({ offset: true }),
  })
  .refine(
    (answer) =>
      answer.answerIndex === null || answer.correct === (answer.selected === answer.answerIndex),
  );

export type MockAnswer = z.infer<typeof answerSchema>;

const slotSchema = z.object({
  questionId: z.string().min(1).max(160),
  requestId: z.uuid(),
  answer: answerSchema.nullable(),
  prepared: choice.nullable(),
  hintUsed: z.boolean(),
  skipped: z.boolean(),
});

const time = z.number().int().nonnegative().max(8_640_000_000_000_000);
const sessionSchema = z
  .object({
    version: z.literal(1),
    id: z.uuid(),
    config: configSchema,
    startedAt: time,
    deadline: time.nullable(),
    cursor: z.number().int().nonnegative(),
    slots: z.array(slotSchema).min(1).max(MOCK_MAX_QUESTIONS),
    finishReason: z.enum(["concluido", "tempo", "encerrado"]).nullable(),
    finishedAt: time.nullable(),
  })
  .refine((session) => {
    const count = session.slots.length;
    return (
      count === session.config.count &&
      session.cursor < count &&
      new Set(session.slots.map(({ questionId }) => questionId)).size === count &&
      new Set(session.slots.map(({ requestId }) => requestId)).size === count &&
      (session.finishReason === null) === (session.finishedAt === null) &&
      (session.finishedAt === null || session.finishedAt >= session.startedAt) &&
      session.deadline ===
        (session.config.minutes === null
          ? null
          : session.startedAt + session.config.minutes * 60_000) &&
      session.slots.every(
        ({ questionId, requestId, answer, skipped }) =>
          !answer || (!skipped && answer.id === requestId && answer.questionId === questionId),
      )
    );
  });

export type MockSession = z.infer<typeof sessionSchema>;

export function mockQuota(practice: MockPractice, now: Date) {
  if (practice.hasPlus)
    return { remaining: MOCK_MAX_QUESTIONS, alreadyAnswered: new Set<string>() };
  const today = practiceDay(now, practice.source);
  const answeredToday = practice.attempts.filter(
    ({ at }) => practiceDay(new Date(at), practice.source) === today,
  );
  const todayIds = new Set(answeredToday.map(({ questionId }) => questionId));
  return {
    remaining: Math.max(
      0,
      5 - (practice.source === "account" ? answeredToday.length : todayIds.size),
    ),
    alreadyAnswered:
      practice.source === "account"
        ? new Set(practice.attempts.map(({ questionId }) => questionId))
        : todayIds,
  };
}

export function mockEligibleQuestions(
  config: MockConfig,
  practice: MockPractice,
  now: Date,
  questions: readonly Question[] = QUESTIONS,
) {
  const { alreadyAnswered } = mockQuota(practice, now);
  const areas = new Set(config.areas);
  const subjects = new Set(config.subjects);
  const otherLanguage = config.foreignLanguage === "Inglês" ? "Espanhol" : "Inglês";
  return questions.filter(
    (question) =>
      areas.has(question.area) &&
      !alreadyAnswered.has(question.id) &&
      question.subject !== otherLanguage &&
      (subjects.size === 0 || (question.subject !== undefined && subjects.has(question.subject))),
  );
}

export function mockPoolForLevel(questions: readonly Question[], level: MockLevel) {
  return level === "mista"
    ? questions
    : questions.filter((question) => MOCK_DIFFICULTY[question.id]?.level === level);
}

function shuffle<T>(values: readonly T[], random: () => number): T[] {
  const next = [...values];
  for (let index = next.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [next[index], next[other]] = [next[other]!, next[index]!];
  }
  return next;
}

/** Round-robin across areas, or selected subjects, so a larger pool cannot crowd out a smaller one. */
export function selectMockQuestions(
  pool: readonly Question[],
  count: number,
  bySubject: boolean,
  random = Math.random,
) {
  const groups = new Map<string, Question[]>();
  const seen = new Set<string>();
  for (const question of pool) {
    if (seen.has(question.id)) continue;
    seen.add(question.id);
    const key = bySubject ? (question.subject ?? question.area) : question.area;
    const group = groups.get(key) ?? [];
    group.push(question);
    groups.set(key, group);
  }
  const queues = shuffle([...groups.values()], random).map((group) => shuffle(group, random));
  const selected: Question[] = [];
  for (let round = 0; selected.length < count; round++) {
    const start = selected.length;
    for (const queue of queues) {
      const item = queue[round];
      if (item) selected.push(item);
      if (selected.length === count) break;
    }
    if (selected.length === start) break;
  }
  return selected;
}

export function createMockExam(
  config: MockConfig,
  practice: MockPractice,
  now = new Date(),
  { random = Math.random, makeId = () => crypto.randomUUID() } = {},
): MockSession | null {
  const parsed = configSchema.safeParse(config);
  if (!parsed.success || !Number.isFinite(now.getTime())) return null;
  const normalized = parsed.data;
  const allowedSubjects = new Set(normalized.areas.flatMap((area) => SUBJECTS[area]));
  if (
    normalized.subjects.some(
      (subject) =>
        !allowedSubjects.has(subject) ||
        (FOREIGN_LANGUAGES.some((language) => language === subject) &&
          subject !== normalized.foreignLanguage),
    ) ||
    normalized.count > mockQuota(practice, now).remaining
  )
    return null;
  const pool = mockPoolForLevel(
    mockEligibleQuestions(normalized, practice, now),
    normalized.difficulty,
  );
  const questions = selectMockQuestions(
    pool,
    normalized.count,
    normalized.subjects.length > 0,
    random,
  );
  if (questions.length !== normalized.count) return null;
  const startedAt = now.getTime();
  return sessionSchema.parse({
    version: 1,
    id: makeId(),
    config: normalized,
    startedAt,
    deadline: normalized.minutes === null ? null : startedAt + normalized.minutes * 60_000,
    cursor: 0,
    slots: questions.map(({ id }) => ({
      questionId: id,
      requestId: makeId(),
      answer: null,
      prepared: null,
      hintUsed: false,
      skipped: false,
    })),
    finishReason: null,
    finishedAt: null,
  });
}

export function mockSessionKey(owner: string) {
  return "focli:enem:mock:v1:" + encodeURIComponent(owner);
}

export function readMockExam(storage: Pick<Storage, "getItem">, owner: string): MockSession | null {
  if (owner === "unavailable") return null;
  try {
    const raw = storage.getItem(mockSessionKey(owner));
    return raw ? (sessionSchema.safeParse(JSON.parse(raw)).data ?? null) : null;
  } catch {
    return null;
  }
}

export function writeMockExam(
  storage: Pick<Storage, "setItem" | "removeItem">,
  owner: string,
  session: MockSession | null,
) {
  if (owner === "unavailable") throw new Error("Sessão indisponível.");
  const key = mockSessionKey(owner);
  if (session) storage.setItem(key, JSON.stringify(sessionSchema.parse(session)));
  else storage.removeItem(key);
}

export function mockExpired(session: MockSession, now: number) {
  return session.deadline !== null && now >= session.deadline;
}

export function finishMockExam(
  session: MockSession,
  reason: NonNullable<MockSession["finishReason"]>,
  now: number,
): MockSession {
  return session.finishReason
    ? session
    : {
        ...session,
        finishReason: reason,
        finishedAt: Math.max(now, session.startedAt),
      };
}

export function confirmMockAnswer(session: MockSession, answer: MockAnswer): MockSession {
  const slot = session.slots[session.cursor];
  if (
    session.finishReason ||
    !slot ||
    slot.answer ||
    slot.skipped ||
    slot.questionId !== answer.questionId ||
    slot.requestId !== answer.id ||
    !answerSchema.safeParse(answer).success
  )
    return session;
  return {
    ...session,
    slots: session.slots.map((item, index) =>
      index === session.cursor ? { ...item, answer, prepared: null } : item,
    ),
  };
}

export function prepareMockAnswer(
  session: MockSession,
  selected: number,
  now: number,
): MockSession {
  const slot = session.slots[session.cursor];
  if (
    session.finishReason ||
    mockExpired(session, now) ||
    !slot ||
    slot.answer ||
    slot.skipped ||
    !choice.safeParse(selected).success
  )
    return session;
  return {
    ...session,
    slots: session.slots.map((item, index) =>
      index === session.cursor ? { ...item, prepared: selected } : item,
    ),
  };
}

export function markMockHint(session: MockSession): MockSession {
  const slot = session.slots[session.cursor];
  if (
    session.finishReason ||
    !session.config.hints ||
    !slot ||
    slot.hintUsed ||
    slot.answer ||
    slot.skipped
  )
    return session;
  return {
    ...session,
    slots: session.slots.map((item, index) =>
      index === session.cursor ? { ...item, hintUsed: true } : item,
    ),
  };
}

export function advanceMockExam(session: MockSession, now: number, skip = false): MockSession {
  const slot = session.slots[session.cursor];
  if (session.finishReason || !slot || (!slot.answer && !skip)) return session;
  const slots =
    !slot.answer && skip
      ? session.slots.map((item, index) =>
          index === session.cursor ? { ...item, skipped: true } : item,
        )
      : session.slots;
  if (mockExpired(session, now)) return finishMockExam({ ...session, slots }, "tempo", now);
  const next = session.cursor + 1;
  return next < slots.length
    ? { ...session, slots, cursor: next }
    : finishMockExam({ ...session, slots }, "concluido", now);
}

/** Recover only own persisted request UUIDs, never unrelated attempts of the same question. */
export function resumeMockExam(
  session: MockSession,
  attempts: readonly Attempt[],
  now: number,
): MockSession {
  const byRequest = new Map<string, Attempt>();
  for (const attempt of attempts) {
    if ("id" in attempt && typeof attempt.id === "string") byRequest.set(attempt.id, attempt);
  }
  const slots = session.slots.map((slot) => {
    if (slot.answer || slot.skipped) return slot;
    const attempt = byRequest.get(slot.requestId);
    if (!attempt || attempt.questionId !== slot.questionId) return slot;
    // The account snapshot confirms correctness but does not include the original key.
    const answer = answerSchema.safeParse({
      ...attempt,
      id: slot.requestId,
      answerIndex: attempt.correct ? attempt.selected : null,
    });
    return answer.success ? { ...slot, answer: answer.data, prepared: null } : slot;
  });
  const recovered = { ...session, slots };
  if (recovered.finishReason) return recovered;
  if (mockExpired(recovered, now)) return finishMockExam(recovered, "tempo", now);
  const cursor = slots.findIndex(({ answer, skipped }) => !answer && !skipped);
  return cursor >= 0 ? { ...recovered, cursor } : finishMockExam(recovered, "concluido", now);
}

export function mockResults(session: MockSession) {
  const byArea = new Map<Area, { total: number; answered: number; correct: number }>();
  let correct = 0;
  let answered = 0;
  let hints = 0;
  for (const slot of session.slots) {
    answered += Number(Boolean(slot.answer));
    correct += Number(slot.answer?.correct === true);
    hints += Number(slot.hintUsed);
    const question = QUESTIONS_BY_ID.get(slot.questionId);
    if (!question) continue;
    const row = byArea.get(question.area) ?? { total: 0, answered: 0, correct: 0 };
    row.total++;
    row.answered += Number(Boolean(slot.answer));
    row.correct += Number(slot.answer?.correct === true);
    byArea.set(question.area, row);
  }
  return {
    answered,
    correct,
    wrong: answered - correct,
    blank: session.slots.length - answered,
    hints,
    byArea,
  };
}

export const MOCK_HINTS: Record<Area, string> = {
  Matemática:
    "Separe os dados do que a questão pede. Confira as unidades antes de montar a relação.",
  Linguagens: "Volte ao comando e procure no texto uma passagem que sustente sua escolha.",
  "Ciências da Natureza":
    "Identifique o fenômeno e as condições do enunciado antes de comparar as alternativas.",
  "Ciências Humanas": "Observe quem fala, em que contexto e o que o texto procura explicar.",
};
