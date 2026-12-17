export type MissionKey = "questao_dia" | "cinco_questoes" | "ciclo_questoes";

export const MISSIONS: {
  key: MissionKey;
  n: string;
  title: string;
  text: string;
  xp: number;
  time: string;
  tag: string;
  cta: string;
  tone: "mint" | "primary" | "peach";
}[] = [
  { key: "questao_dia", n: "01", title: "Uma questão hoje", text: "Responda uma questão. Certa ou errada, o primeiro passo já conta.", xp: 10, time: "1 questão", tag: "Um primeiro passo", cta: "Responder uma questão", tone: "mint" },
  { key: "cinco_questoes", n: "02", title: "Cinco questões", text: "Responda cinco questões diferentes hoje. O ritmo vale mais do que o acerto.", xp: 25, time: "5 questões", tag: "Prática do dia", cta: "Continuar no banco", tone: "primary" },
  { key: "ciclo_questoes", n: "03", title: "Feche o ciclo", text: "Depois de responder uma questão, registre uma pequena vitória do seu dia.", xp: 15, time: "1 registro", tag: "Celebre seu avanço", cta: "Registrar vitória", tone: "peach" },
];

export const SESSION_XP = 20;

export const JOURNEYS = [
  { key: "primeiros-passos", title: "Primeiros passos contra a procrastinação", text: "Saia do “depois eu faço” com passos que cabem no seu dia.", days: 7, premium: false,
    steps: ["Escolha uma tarefa adiada", "Divida em um passo de 5 minutos", "Faça só esse passo", "Repita amanhã, sem cobrança", "Faça uma sessão de 15 minutos", "Celebre o que avançou", "Planeje o próximo pequeno passo"] },
  { key: "estudo", title: "Estudo sem distrações", text: "Encontre seu ritmo e faça o aprendizado acontecer.", days: 14, premium: false,
    steps: Array.from({ length: 14 }, (_, i) => ["Prepare seu cantinho de estudo", "Silencie as notificações", "Uma sessão de 15 minutos", "Revise o que aprendeu", "Duas sessões com pausa", "Explique em voz alta", "Descanse sem culpa"][i % 7]) },
  { key: "rotina", title: "Retomando a rotina", text: "Recomeçar também é uma conquista. Vá no seu tempo.", days: 10, premium: true, steps: [] as string[] },
  { key: "trabalho", title: "Foco para trabalhar", text: "Mais intenção no trabalho, mais espaço para a vida.", days: 14, premium: true, steps: [] as string[] },
  { key: "celular", title: "Menos celular, mais presença", text: "Reconecte sua atenção ao que realmente importa.", days: 7, premium: true, steps: [] as string[] },
];

export function levelInfo(xp: number) {
  const level = Math.floor(xp / 100) + 1;
  const inLevel = xp % 100;
  return { level, inLevel, toNext: 100 - inLevel };
}

export function stageOf(xp: number): 1 | 2 | 3 {
  return xp >= 300 ? 3 : xp >= 100 ? 2 : 1;
}

export const STAGES = [
  { stage: 1 as const, name: "Broto", text: "O primeiro encontro", xp: 0 },
  { stage: 2 as const, name: "Companheiro", text: "Uma amizade que floresce", xp: 100 },
  { stage: 3 as const, name: "Guardião do Foco", text: "Juntos, ainda mais longe", xp: 300 },
];

export function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function saoPauloDay(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const part = (name: string) => parts.find((value) => value.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
