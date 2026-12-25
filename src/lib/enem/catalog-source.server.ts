import archiveBooklets from "./archive-practice-booklets.json";
import officialBooklets from "./official-booklets.json";
import { COMMENTARIES } from "./commentaries";
import { PROMPTS_2020_REAPLICACAO } from "./prompts-2020-reaplicacao";
import { PROMPTS_2022_DIGITAL_ENGLISH } from "./prompts-2022-digital-english";
import { PROMPTS_2022_DIGITAL_SPANISH } from "./prompts-2022-digital-spanish";
import { PROMPTS_2022_DIGITAL_D2 } from "./prompts-2022-digital-d2";
import { PROMPTS_2024_HUMANAS } from "./prompts-2024-humanas";
import { PROMPTS_2024_LINGUAGENS } from "./prompts-2024-linguagens";
import { PROMPTS_2024_MATEMATICA } from "./prompts-2024-matematica";
import { PROMPTS_2024_NATUREZA } from "./prompts-2024-natureza";
import { PROMPTS_2024_PPL_D1 } from "./prompts-2024-ppl-d1";
import { PROMPTS_2024_PPL_D2 } from "./prompts-2024-ppl-d2";
import { PROMPTS_2024_REGULAR_EXTRA } from "./prompts-2024-regular-extra";
import { classifyRegular2024 } from "./taxonomy-2024";
import { buildStyleQuestions } from "./style";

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

const SOURCE = "https://download.inep.gov.br/enem/provas_e_gabaritos/";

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

// The practice text is an editorial summary. The PDF preserves the original
// question, illustrations and sources. Never use a booklet number as a unique ID.
export const DAILY_MISSION: readonly Question[] = [
  {
    id: "2024-regular-d2-cd7-140",
    title: "Porcentagem na maratona de questões",
    topic: "Porcentagem",
    area: "Matemática",
    subject: "Matemática",
    applications: ["Regular"],
    year: 2024,
    day: 2,
    booklet: "Caderno 7 azul",
    number: 140,
    prompt:
      "Em uma maratona de 200 questões, João acertou 75%. Felipe acertou 30% menos questões que João. Pelas faixas abaixo, quais conceitos os dois receberam, respectivamente?",
    note: "Abaixo de 50%: insatisfatório · 50% a menos de 60%: regular · 60% a menos de 75%: bom · 75% a menos de 90%: muito bom · 90% ou mais: excelente",
    options: [
      "Muito bom e bom",
      "Muito bom e regular",
      "Muito bom e insatisfatório",
      "Bom e regular",
      "Bom e insatisfatório",
    ],
    answer: 1,
    explanation: [
      "João acertou 75% de 200, ou 150 questões. Seu conceito é muito bom.",
      "Felipe acertou 30% menos do que João. A base da redução são os 150 acertos: 70% de 150 = 105.",
      "105 de 200 equivale a 52,5%. Portanto, o conceito de Felipe é regular.",
    ],
    exam: SOURCE + "2024_PV_impresso_D2_CD7.pdf#page=17",
    key: SOURCE + "2024_GB_impresso_D2_CD7.pdf",
  },
  {
    id: "2022-digital-d2-cd5-136",
    title: "Média e reajuste salarial",
    topic: "Média ponderada",
    area: "Matemática",
    subject: "Matemática",
    applications: ["Digital"],
    year: 2022,
    day: 2,
    booklet: "Caderno 5 amarelo",
    number: 136,
    prompt:
      "Uma universidade paga R$ 8.000 a cada um de seus 60 mestres e R$ 12.000 a cada um de seus 40 doutores. Os mestres terão um reajuste de 25%. Qual é o maior reajuste possível para os doutores se o novo salário médio dos professores não pode passar de R$ 12.240?",
    options: ["14,4%", "20,7%", "22,0%", "30,0%", "37,5%"],
    answer: 3,
    explanation: [
      "Após o reajuste, cada mestre recebe R$ 10.000. São R$ 600.000 para os 60 mestres.",
      "O total permitido para os 100 professores é R$ 1.224.000, deixando R$ 624.000 para os 40 doutores.",
      "Cada doutor pode receber até R$ 15.600, um aumento de 30% sobre R$ 12.000.",
    ],
    exam: SOURCE + "2022_PV_digital_D2_CD5.pdf",
    key: SOURCE + "2022_GB_digital_D2_CD5.pdf",
  },
  {
    id: "2024-ppl-d1-cd2-49",
    title: "Modernização e concentração de terras",
    topic: "Estrutura fundiária",
    area: "Ciências Humanas",
    subject: "Geografia",
    applications: ["PPL", "2ª aplicação"],
    year: 2024,
    day: 1,
    booklet: "Caderno 2 amarelo",
    number: 49,
    prompt:
      "Élisée Reclus reconhece a adoção de técnicas modernas em grandes propriedades, mas observa que a maior parte da população continua sem acesso à terra. Segundo essa crítica, o que a modernização manteve?",
    options: [
      "Estrutura fundiária",
      "Índice produtivo",
      "Técnica agrícola",
      "Ganho econômico",
      "Variedade genética",
    ],
    answer: 0,
    explanation: [
      "O texto distingue a adoção de novas técnicas da distribuição da terra.",
      "Mesmo com a modernização, a propriedade continua concentrada. Essa distribuição é a estrutura fundiária.",
    ],
    exam: SOURCE + "2024_PV_reaplicacao_PPL_D1_CD2.pdf#page=20",
    key: SOURCE + "2024_GB_reaplicacao_PPL_D1_CD2.pdf",
  },
  {
    id: "2020-reaplicacao-d2-cd7-91",
    title: "Alcance de um salto na Lua",
    topic: "Gravitação e movimento",
    area: "Ciências da Natureza",
    subject: "Física",
    applications: ["2ª aplicação", "PPL"],
    year: 2020,
    day: 2,
    booklet: "Caderno 7 azul",
    number: 91,
    prompt:
      "A gravidade lunar vale cerca de um sexto da terrestre. Como muda o alcance horizontal de um salto oblíquo na Lua, em comparação com o mesmo salto na Terra, mantendo as condições iniciais?",
    options: [
      "Diminui devido à força normal.",
      "Diminui porque o salto é mais alto.",
      "Permanece igual pelo mesmo impulso inicial.",
      "Aumenta porque a aceleração da gravidade é menor.",
      "Aumenta pela falta de resistência do ar.",
    ],
    answer: 3,
    explanation: [
      "A componente vertical da velocidade diminui mais lentamente quando a gravidade é menor.",
      "O salto fica mais tempo no ar. Com a mesma velocidade horizontal inicial, o alcance aumenta.",
    ],
    exam: SOURCE + "2020_PV_reaplicacao_PPL_D2_CD7.pdf#page=2",
    key: SOURCE + "2020_GB_reaplicacao_PPL_D2_CD7.pdf",
  },
  {
    id: "2024-regular-d1-cd4-7",
    title: "O sentido da viagem em um poema",
    topic: "Metáfora no poema",
    area: "Linguagens",
    subject: "Literatura",
    applications: ["Regular"],
    year: 2024,
    day: 1,
    booklet: "Caderno 4 verde",
    number: 7,
    prompt:
      "Em um poema de Alice Ruiz, viajantes levam bagagens e se despedem como se pudessem chegar a um lugar onde não encontrariam a si mesmos. O que o deslocamento representa?",
    options: [
      "Buscar novos encontros.",
      "Fugir da própria identidade.",
      "Procurar lugares inexplorados.",
      "Viver experiências incomuns.",
      "Desaparecer da vida em sociedade.",
    ],
    answer: 1,
    explanation: [
      "A viagem funciona como metáfora. O ponto central é o desejo de chegar a um lugar onde a pessoa possa escapar de si mesma.",
    ],
    exam: SOURCE + "2024_PV_impresso_D1_CD4_superampliada.pdf",
    key: SOURCE + "2024_GB_impresso_D1_CD4.pdf",
  },
];

const LETTER_OPTIONS: Question["options"] = [
  "Alternativa A",
  "Alternativa B",
  "Alternativa C",
  "Alternativa D",
  "Alternativa E",
];

export type EditorialPrompt = Required<Pick<Question, "title" | "prompt" | "options">> &
  Pick<Question, "passage" | "subject" | "topic">;

const EDITORIAL_PROMPTS = new Map<string, Readonly<Partial<Record<number, EditorialPrompt>>>>([
  ["2020-reaplicacao-d2-cd7", PROMPTS_2020_REAPLICACAO],
  ["2022-digital-d1-cd1-en", PROMPTS_2022_DIGITAL_ENGLISH],
  ["2022-digital-d1-cd1-es", PROMPTS_2022_DIGITAL_SPANISH],
  ["2022-digital-d2-cd5", PROMPTS_2022_DIGITAL_D2],
  ["2024-ppl-d1-cd2", PROMPTS_2024_PPL_D1],
  ["2024-ppl-d2-cd7", PROMPTS_2024_PPL_D2],
  ["2024-regular-d1-cd4", { ...PROMPTS_2024_LINGUAGENS, ...PROMPTS_2024_HUMANAS }],
  [
    "2024-regular-d2-cd7",
    { ...PROMPTS_2024_NATUREZA, ...PROMPTS_2024_MATEMATICA, ...PROMPTS_2024_REGULAR_EXTRA },
  ],
]);

function fromBooklet(
  booklet: (typeof officialBooklets | typeof archiveBooklets)[number],
): Question[] {
  const prompts = EDITORIAL_PROMPTS.get(booklet.id);
  return booklet.items.map(([number, page, answer, language]) => {
    if (
      typeof number !== "number" ||
      typeof page !== "number" ||
      (answer !== 0 && answer !== 1 && answer !== 2 && answer !== 3 && answer !== 4) ||
      (language !== undefined && language !== "Inglês" && language !== "Espanhol") ||
      (booklet.day !== 1 && booklet.day !== 2)
    ) {
      throw new Error("Item inválido no índice do Inep: " + booklet.id);
    }
    const area =
      number <= 45
        ? "Linguagens"
        : number <= 90
          ? "Ciências Humanas"
          : number <= 135
            ? "Ciências da Natureza"
            : "Matemática";
    const suffix = language === "Inglês" ? "-en" : language === "Espanhol" ? "-es" : "";
    const id = booklet.id + "-" + number + suffix;
    const commentary = COMMENTARIES[id];
    const editorialPrompt = prompts?.[number];
    const classification = classifyRegular2024(booklet.id, number);
    const subject =
      language ??
      commentary?.subject ??
      classification?.[0] ??
      editorialPrompt?.subject ??
      (area === "Matemática" ? area : undefined);
    const topic = commentary?.topic ?? classification?.[1] ?? editorialPrompt?.topic;
    if (
      (subject && !SUBJECTS[area].includes(subject)) ||
      (language && commentary?.subject && commentary.subject !== language)
    ) {
      throw new Error("Matéria incompatível com o caderno oficial: " + id);
    }
    if (commentary && commentary.answer !== answer) {
      throw new Error("A resolução não corresponde ao gabarito oficial: " + id);
    }
    return {
      id,
      title:
        editorialPrompt?.title ??
        commentary?.title ??
        "Questão " + number + " · " + (language ?? area),
      ...(topic ? { topic } : {}),
      area,
      ...(subject ? { subject } : {}),
      applications: APPLICATIONS.filter((app) => booklet.applications.includes(app)),
      year: booklet.year,
      day: booklet.day,
      booklet: booklet.booklet,
      number,
      ...(editorialPrompt?.passage ? { passage: editorialPrompt.passage } : {}),
      ...(editorialPrompt ? { prompt: editorialPrompt.prompt } : {}),
      page,
      options: editorialPrompt?.options ?? LETTER_OPTIONS,
      answer,
      explanation: commentary?.explanation ?? [],
      exam: booklet.exam + "#page=" + page,
      key: booklet.key,
    };
  });
}

const commentedIds = new Set(DAILY_MISSION.map((question) => question.id));
export const BASE_QUESTIONS: readonly Question[] = [
  ...DAILY_MISSION,
  ...officialBooklets.flatMap(fromBooklet).filter((question) => !commentedIds.has(question.id)),
];
export const ARCHIVE_QUESTIONS = archiveBooklets.flatMap(fromBooklet);
export const OFFICIAL_QUESTIONS: readonly Question[] = [...BASE_QUESTIONS, ...ARCHIVE_QUESTIONS];
export const STYLE_QUESTIONS: readonly Question[] = buildStyleQuestions(true);
export const QUESTIONS = [...OFFICIAL_QUESTIONS, ...STYLE_QUESTIONS];
export const QUESTIONS_BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));

export function origin(question: Question) {
  if (question.applications.includes("Estilo ENEM")) {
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
    if (filters.commented && question.explanation.length === 0) return false;
    if (filters.area && question.area !== filters.area) return false;
    if (filters.subject && question.subject !== filters.subject) return false;
    if (
      filters.year &&
      (question.applications.includes("Estilo ENEM") || String(question.year) !== filters.year)
    )
      return false;
    if (filters.application && !question.applications.some((app) => app === filters.application))
      return false;
    return !query || Boolean(searchIndex.get(question.id)?.includes(query));
  });
}
