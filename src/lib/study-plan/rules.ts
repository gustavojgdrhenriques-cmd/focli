import rawCatalog from "./sisu-2026.json";

type StudyPlanCatalog = {
  collectedAt: string;
  sisuEdition: number;
  weightsSourceUrl: string;
  weightsSourceModified: string;
  weightsSourceLabel: string;
  cutoffSourceUrl: string;
  cutoffLabel: string;
  triYear: number;
  triSourceUrl: string;
  triSourceLabel: string;
  courses: StudyCourse[];
};

export const MINUTES_PER_QUESTION = 4;
export const FREE_DAILY_QUESTIONS = 5;
export const MIN_AREA_SHARE = 0.08;
export const WEAK_AREA_BOOST = 1.5;
export const FINAL_STRETCH_DAYS = 14;
export const TRI_FACTOR = {
  matematica: 1.616,
  natureza: 1.388,
  redacao: 1.269,
  humanas: 1.131,
  linguagens: 1,
} as const;

export const PLAN_AREAS = ["linguagens", "humanas", "natureza", "matematica", "redacao"] as const;
export type PlanArea = (typeof PLAN_AREAS)[number];
export type QuestionArea = Exclude<PlanArea, "redacao">;

export const AREA_LABEL: Record<PlanArea, string> = {
  linguagens: "Linguagens",
  humanas: "Ciências Humanas",
  natureza: "Ciências da Natureza",
  matematica: "Matemática",
  redacao: "Redação",
};

export const QUESTION_AREA_PARAM: Record<
  QuestionArea,
  "Linguagens" | "Ciências Humanas" | "Ciências da Natureza" | "Matemática"
> = {
  linguagens: "Linguagens",
  humanas: "Ciências Humanas",
  natureza: "Ciências da Natureza",
  matematica: "Matemática",
};

const QUESTION_AREAS: QuestionArea[] = ["linguagens", "humanas", "natureza", "matematica"];

export type CourseWeights = Record<PlanArea, number>;
export type StudyCourse = {
  id: string;
  nome: string;
  destaque: boolean;
  pesos: CourseWeights;
  notaCorte: number | null;
};

export const STUDY_PLAN_CATALOG = rawCatalog as StudyPlanCatalog;
export const STUDY_COURSES = STUDY_PLAN_CATALOG.courses;

export type StudyPlanInput = {
  courseId: string;
  deadline: string;
  hoursPerDay: number;
  weekdays: number[];
  weakAreas: PlanArea[];
  goal?: string;
};

export type DayKind = "pratica" | "revisao" | "reta_final" | "revisao_geral";

export type DayBlock = {
  area: PlanArea;
  questions: number;
  minutes: number;
  freeQuestions: number;
};

export type PlanDay = {
  date: string;
  kind: DayKind;
  blocks: DayBlock[];
  questions: number;
  freeQuestions: number;
};

export type PlanWeek = {
  index: number;
  start: string;
  finalStretch: boolean;
  days: PlanDay[];
};

export type StudyPlan = {
  generatedOn: string;
  courseId: string;
  courseName: string;
  deadline: string;
  hoursPerDay: number;
  weekdays: number[];
  weakAreas: PlanArea[];
  goal?: string;
  slotsPerDay: number;
  questionsPerDay: number;
  exceedsFreeLimit: boolean;
  shares: CourseWeights;
  weights: CourseWeights;
  triOnly: boolean;
  cutoff: number | null;
  weeks: PlanWeek[];
};

export function courseById(id: string): StudyCourse | undefined {
  return STUDY_COURSES.find((course) => course.id === id);
}

export function searchCourses(query: string): StudyCourse[] {
  const term = normalize(query.trim());
  if (!term) return STUDY_COURSES.filter((course) => course.destaque);
  return STUDY_COURSES.filter((course) =>
    normalize(`${course.nome} ${course.id}`).includes(term),
  ).slice(0, 40);
}

export function questionsFromHours(hoursPerDay: number): number {
  return Math.floor((hoursPerDay * 60) / MINUTES_PER_QUESTION);
}

export function priorities(weights: CourseWeights, weakAreas: readonly PlanArea[]): CourseWeights {
  const triOnly = PLAN_AREAS.every((area) => weights[area] === 1);
  const weak = new Set(weakAreas);
  const result = {} as CourseWeights;
  for (const area of PLAN_AREAS) {
    const weight = triOnly ? 1 : weights[area];
    result[area] = weight * TRI_FACTOR[area] * (weak.has(area) ? WEAK_AREA_BOOST : 1);
  }
  return result;
}

export function sharesForWeights(
  weights: CourseWeights,
  weakAreas: readonly PlanArea[] = [],
): CourseWeights {
  return sharesFromPriorities(priorities(weights, weakAreas));
}

export function planoGeradoParams(plan: StudyPlan, userType: "guest" | "authenticated") {
  return {
    user_type: userType,
    curso: plan.courseId,
    semanas: plan.weeks.length,
    questoes_dia: plan.questionsPerDay,
    excede_limite_gratis: plan.exceedsFreeLimit,
    horas_dia: plan.hoursPerDay,
    dias_semana: plan.weekdays.length,
  };
}

export function buildPlan(input: StudyPlanInput, today: string): StudyPlan {
  const course = courseById(input.courseId);
  if (!course) throw new Error("Escolha um curso da lista.");
  if (!isIsoDate(today) || !isIsoDate(input.deadline)) throw new Error("Informe uma data válida.");
  if (input.deadline < today) throw new Error("A data precisa ser hoje ou um dia seguinte.");
  const weekdays = [...new Set(input.weekdays)].filter((day) => day >= 0 && day <= 6).sort();
  if (weekdays.length === 0) throw new Error("Escolha ao menos um dia da semana.");
  if (!Number.isFinite(input.hoursPerDay) || input.hoursPerDay < 0.5 || input.hoursPerDay > 12) {
    throw new Error("Use entre 0,5 e 12 horas por dia.");
  }
  const weakAreas = PLAN_AREAS.filter((area) => input.weakAreas.includes(area));
  const triOnly = PLAN_AREAS.every((area) => course.pesos[area] === 1);
  const shares = sharesForWeights(course.pesos, weakAreas);
  const slotsPerDay = questionsFromHours(input.hoursPerDay);
  const allocation = allocateWithMinimum(slotsPerDay, shares);
  const questionsPerDay = QUESTION_AREAS.reduce((sum, area) => sum + allocation[area], 0);
  const freeAllocation = freeQuestionAllocation(allocation);
  const dates = studyDates(today, input.deadline, weekdays);
  const finalDates = new Set(dates.filter((date) => inFinalStretch(date, input.deadline, dates)));
  const weeks = groupWeeks(dates, finalDates, allocation, freeAllocation);
  const goal = input.goal?.trim();
  return {
    generatedOn: today,
    courseId: course.id,
    courseName: course.nome,
    deadline: input.deadline,
    hoursPerDay: input.hoursPerDay,
    weekdays,
    weakAreas,
    ...(goal ? { goal: goal.slice(0, 280) } : {}),
    slotsPerDay,
    questionsPerDay,
    exceedsFreeLimit: questionsPerDay > FREE_DAILY_QUESTIONS,
    shares,
    weights: course.pesos,
    triOnly,
    cutoff: course.notaCorte,
    weeks,
  };
}

function sharesFromPriorities(raw: CourseWeights): CourseWeights {
  const total = PLAN_AREAS.reduce((sum, area) => sum + raw[area], 0);
  const values = PLAN_AREAS.map((area) => raw[area] / total);
  for (let pass = 0; pass < PLAN_AREAS.length; pass += 1) {
    let deficit = 0;
    const flexible: number[] = [];
    for (let index = 0; index < values.length; index += 1) {
      const value = values[index] ?? 0;
      if (value < MIN_AREA_SHARE) {
        deficit += MIN_AREA_SHARE - value;
        values[index] = MIN_AREA_SHARE;
      } else if (value > MIN_AREA_SHARE) flexible.push(index);
    }
    if (deficit <= 1e-12) break;
    const room = flexible.reduce((sum, index) => sum + ((values[index] ?? 0) - MIN_AREA_SHARE), 0);
    if (room <= 1e-12) break;
    for (const index of flexible) {
      const value = values[index] ?? 0;
      values[index] = value - (deficit * (value - MIN_AREA_SHARE)) / room;
    }
  }
  const sum = values.reduce((totalShare, value) => totalShare + (value ?? 0), 0);
  const shares = {} as CourseWeights;
  PLAN_AREAS.forEach((area, index) => {
    shares[area] = (values[index] ?? 0) / sum;
  });
  return shares;
}

function allocate(
  total: number,
  shares: CourseWeights,
  areas: readonly PlanArea[] = PLAN_AREAS,
): CourseWeights {
  const raw = areas.map((area) => shares[area] * total);
  const counts = raw.map((value) => Math.floor(value));
  let left = total - counts.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const item of order) {
    if (left <= 0) break;
    counts[item.index] = (counts[item.index] ?? 0) + 1;
    left -= 1;
  }
  const result = emptyCounts();
  areas.forEach((area, index) => {
    result[area] = counts[index] ?? 0;
  });
  return result;
}

function allocateWithMinimum(total: number, shares: CourseWeights): CourseWeights {
  if (total < PLAN_AREAS.length) return allocate(total, shares);
  const counts = emptyCounts();
  for (const area of PLAN_AREAS) counts[area] = 1;
  const rest = allocate(total - PLAN_AREAS.length, shares);
  for (const area of PLAN_AREAS) counts[area] += rest[area];
  return counts;
}

function freeQuestionAllocation(full: CourseWeights): Record<QuestionArea, number> {
  const total = QUESTION_AREAS.reduce((sum, area) => sum + full[area], 0);
  if (total <= FREE_DAILY_QUESTIONS) {
    return Object.fromEntries(QUESTION_AREAS.map((area) => [area, full[area]])) as Record<
      QuestionArea,
      number
    >;
  }
  const weight = emptyCounts();
  for (const area of QUESTION_AREAS) weight[area] = full[area] / total;
  const allocated = allocate(FREE_DAILY_QUESTIONS, weight, QUESTION_AREAS);
  return Object.fromEntries(QUESTION_AREAS.map((area) => [area, allocated[area]])) as Record<
    QuestionArea,
    number
  >;
}

function groupWeeks(
  dates: string[],
  finalDates: Set<string>,
  allocation: CourseWeights,
  freeAllocation: Record<QuestionArea, number>,
): PlanWeek[] {
  const groups = new Map<string, string[]>();
  for (const date of dates) {
    const key = isoWeekStart(date);
    groups.set(key, [...(groups.get(key) ?? []), date]);
  }
  const lastDate = dates[dates.length - 1];
  return [...groups.entries()].map(([start, days], index) => {
    const finalStretch = days.every((date) => finalDates.has(date));
    return {
      index: index + 1,
      start,
      finalStretch,
      days: days.map((date, dayIndex) => {
        const lastInWeek = dayIndex === days.length - 1;
        let kind: DayKind = "pratica";
        if (finalStretch) kind = date === lastDate ? "revisao_geral" : "reta_final";
        else if (lastInWeek) kind = "revisao";
        return dayFromAllocation(date, kind, allocation, freeAllocation);
      }),
    };
  });
}

function dayFromAllocation(
  date: string,
  kind: DayKind,
  allocation: CourseWeights,
  freeAllocation: Record<QuestionArea, number>,
): PlanDay {
  const blocks = PLAN_AREAS.filter((area) => allocation[area] > 0).map((area) => ({
    area,
    questions: area === "redacao" ? 0 : allocation[area],
    minutes: allocation[area] * MINUTES_PER_QUESTION,
    freeQuestions: area === "redacao" ? 0 : freeAllocation[area],
  }));
  const questions = QUESTION_AREAS.reduce((sum, area) => sum + allocation[area], 0);
  return {
    date,
    kind,
    blocks,
    questions,
    freeQuestions: Math.min(FREE_DAILY_QUESTIONS, questions),
  };
}

function inFinalStretch(date: string, deadline: string, dates: string[]): boolean {
  const windowStart = addDays(deadline, -(FINAL_STRETCH_DAYS - 1));
  return dates.some((item) => item < windowStart) && date >= windowStart;
}

function studyDates(start: string, deadline: string, weekdays: number[]): string[] {
  const allowed = new Set(weekdays);
  const dates: string[] = [];
  for (let cursor = start; cursor <= deadline; cursor = addDays(cursor, 1)) {
    if (allowed.has(utcWeekday(cursor))) dates.push(cursor);
  }
  return dates;
}

function isoWeekStart(iso: string): string {
  const weekday = utcWeekday(iso);
  return addDays(iso, weekday === 0 ? -6 : 1 - weekday);
}

export function addDays(iso: string, days: number): string {
  const date = parseUtc(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function utcWeekday(iso: string): number {
  return parseUtc(iso).getUTCDay();
}

function parseUtc(iso: string): Date {
  if (!isIsoDate(iso)) throw new Error("Data inválida.");
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
  return date.toISOString().slice(0, 10) === value;
}

function emptyCounts(): CourseWeights {
  return { linguagens: 0, humanas: 0, natureza: 0, matematica: 0, redacao: 0 };
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");
}
