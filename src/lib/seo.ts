export const SITE_ORIGIN = "https://focli.com.br";

export const ASSUNTOS_SUBJECT_SLUGS = [
  "matematica",
  "portugues",
  "literatura",
  "artes",
  "educacao-fisica",
  "ingles",
  "espanhol",
  "biologia",
  "fisica",
  "quimica",
  "historia",
  "geografia",
  "filosofia",
  "sociologia",
] as const;

const ASSUNTOS_SUBJECT_SLUG_SET = new Set<string>(ASSUNTOS_SUBJECT_SLUGS);
const ASSUNTO_TOPIC_PATH_RE = /^\/assuntos\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const ASSUNTO_SUBJECT_PATH_RE = /^\/assuntos\/materia\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

// Public acquisition content only; authentication and per-user screens are not search destinations.
export const INDEXABLE_PATHS = [
  "/",
  "/premium",
  "/guia-timer-de-estudo",
  "/plano-de-estudos-enem",
  "/guia-cronograma-de-estudos-enem",
  "/materiais",
  "/assuntos",
  "/materiais/questoes-enem-com-gabarito",
  "/materiais/caderno-de-erros-enem",
  "/materiais/como-estudar-por-questoes-enem",
  "/materiais/melhor-site-questoes-enem",
] as const;

export function isIndexablePath(path: string): boolean {
  if (INDEXABLE_PATHS.some((publicPath) => publicPath === path)) return true;
  const subjectMatch = ASSUNTO_SUBJECT_PATH_RE.exec(path);
  if (subjectMatch?.[1]) return ASSUNTOS_SUBJECT_SLUG_SET.has(subjectMatch[1]);
  const topicMatch = ASSUNTO_TOPIC_PATH_RE.exec(path);
  if (topicMatch?.[1]) return topicMatch[1] !== "materia";
  return false;
}

export function pageSeo(path: string) {
  const url = new URL(path, SITE_ORIGIN).href;
  return {
    meta: [
      { property: "og:url", content: url },
      ...(!isIndexablePath(path) ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
