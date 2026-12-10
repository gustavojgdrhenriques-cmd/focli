import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { isIndexablePath, pageSeo } from "@/lib/seo";
import { sitemapStaticPaths } from "@/lib/sitemap";

describe("Public search visibility", () => {
  it("includes only public product pages and the study guide in the sitemap, never user data or authentication", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(sitemapStaticPaths(router)).toEqual([
      "/",
      "/guia-cronograma-de-estudos-enem",
      "/guia-timer-de-estudo",
      "/materiais",
      "/premium",
    ]);
  });

  it("allows discovery of the public guide with a self-referencing canonical", () => {
    expect(isIndexablePath("/guia-timer-de-estudo")).toBe(true);
    expect(pageSeo("/guia-timer-de-estudo").links).toEqual([
      { rel: "canonical", href: "https://focli.com.br/guia-timer-de-estudo" },
    ]);
  });

  it("allows discovery of the ENEM schedule guide with a self-referencing canonical", () => {
    expect(isIndexablePath("/guia-cronograma-de-estudos-enem")).toBe(true);
    expect(pageSeo("/guia-cronograma-de-estudos-enem").links).toEqual([
      { rel: "canonical", href: "https://focli.com.br/guia-cronograma-de-estudos-enem" },
    ]);
  });

  for (const path of [
    "/hoje",
    "/foco",
    "/progresso",
    "/mascote",
    "/jornadas",
    "/cadastro",
    "/entrar",
    "/redefinir-senha",
  ]) {
    it(`keeps ${path} out of public search`, () => {
      expect(isIndexablePath(path)).toBe(false);
    });
  }
});
