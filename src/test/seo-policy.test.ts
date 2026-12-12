import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { isIndexablePath, pageSeo } from "@/lib/seo";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";
import { sitemapEntries } from "@/routes/sitemap[.]xml";

describe("Public search visibility", () => {
  it("includes only public product pages and the study guide in the sitemap, never user data or authentication", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const paths = sitemapStaticPaths(router);
    expect(paths).toEqual([
      "/",
      "/guia-cronograma-de-estudos-enem",
      "/guia-timer-de-estudo",
      "/materiais",
      "/premium",
    ]);
    const entries = sitemapEntries(paths);
    expect(entries).toEqual([
      { path: "/", lastmod: "2026-11-08" },
      { path: "/guia-cronograma-de-estudos-enem", lastmod: "2026-12-10" },
      { path: "/guia-timer-de-estudo", lastmod: "2026-12-11" },
      { path: "/materiais", lastmod: "2026-12-02" },
      { path: "/premium", lastmod: "2026-12-09" },
    ]);
    const xml = sitemapXML("https://focli.com.br", entries);
    expect(xml).toContain("<loc>https://focli.com.br/</loc><lastmod>2026-11-08</lastmod>");
    expect(xml).toContain("<loc>https://focli.com.br/premium</loc><lastmod>2026-12-09</lastmod>");
    expect(xml).toContain(
      "<loc>https://focli.com.br/guia-timer-de-estudo</loc><lastmod>2026-12-11</lastmod>",
    );
    expect(xml).toContain(
      "<loc>https://focli.com.br/guia-cronograma-de-estudos-enem</loc><lastmod>2026-12-10</lastmod>",
    );
    expect(xml).toContain("<loc>https://focli.com.br/materiais</loc><lastmod>2026-12-02</lastmod>");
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
