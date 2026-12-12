export type MissionKey = "comece" | "foco" | "ciclo";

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
  { key: "comece", n: "01", title: "Só comece", text: "O primeiro passo não precisa ser grande. Abra aquela tarefa e dedique 5 minutinhos.", xp: 10, time: "5 minutos", tag: "Um primeiro passo", cta: "Vamos começar", tone: "mint" },
  { key: "foco", n: "02", title: "Modo foco", text: "Um momento só seu. Deixe as distrações de lado e mergulhe no que importa.", xp: 25, time: "15 minutos", tag: "Atenção plena", cta: "Iniciar sessão", tone: "primary" },
  { key: "ciclo", n: "03", title: "Feche o ciclo", text: "Cada avanço conta. Registre uma pequena vitória do seu dia.", xp: 15, time: "2 minutos", tag: "Celebre seu avanço", cta: "Registrar vitória", tone: "peach" },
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
