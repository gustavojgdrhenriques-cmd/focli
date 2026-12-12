import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { materiaisSitemapEntries } from "@/lib/materiais-articles";
import { isIndexablePath, pageSeo } from "@/lib/seo";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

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

  it("allows discovery of the three study articles with self-referencing canonicals", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const staticPaths = sitemapStaticPaths(router);
    const entries = staticPaths.map((path) => ({ path }));
    entries.push(...materiaisSitemapEntries());
    const xml = sitemapXML("https://focli.com.br", entries);
    for (const entry of materiaisSitemapEntries()) {
      expect(isIndexablePath(entry.path)).toBe(true);
      expect(pageSeo(entry.path).links).toEqual([
        { rel: "canonical", href: `https://focli.com.br${entry.path}` },
      ]);
      expect(JSON.stringify(pageSeo(entry.path).meta)).not.toContain("noindex");
      expect(staticPaths).not.toContain(entry.path);
      expect(xml).toContain(
        `<loc>https://focli.com.br${entry.path}</loc><lastmod>2026-12-12</lastmod>`,
      );
    }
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
