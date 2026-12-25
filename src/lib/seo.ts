export const SITE_ORIGIN = "https://focli.com.br";

// Public acquisition content only; authentication and per-user screens are not search destinations.
export const INDEXABLE_PATHS = [
  "/",
  "/premium",
  "/guia-timer-de-estudo",
  "/plano-de-estudos-enem",
  "/guia-cronograma-de-estudos-enem",
  "/materiais",
  "/materiais/questoes-enem-com-gabarito",
  "/materiais/caderno-de-erros-enem",
  "/materiais/como-estudar-por-questoes-enem",
  "/materiais/melhor-site-questoes-enem",
] as const;

export function isIndexablePath(path: string): boolean {
  return INDEXABLE_PATHS.some((publicPath) => publicPath === path);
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
