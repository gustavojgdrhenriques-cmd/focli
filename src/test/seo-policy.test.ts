import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { assuntosSitemapEntries } from "@/lib/assuntos/loader.server";
import { materiaisSitemapEntries } from "@/lib/materiais-articles";
import { isIndexablePath, pageSeo } from "@/lib/seo";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";
import { sitemapEntries } from "@/routes/sitemap[.]xml";

describe("Public search visibility", () => {
  it("includes only public product pages and the study guide in the sitemap, never user data or authentication", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const paths = sitemapStaticPaths(router);
    expect(paths).toEqual([
      "/",
      "/assuntos",
      "/guia-cronograma-de-estudos-enem",
      "/guia-timer-de-estudo",
      "/materiais",
      "/plano-de-estudos-enem",
      "/premium",
    ]);
    const entries = sitemapEntries(paths);
    expect(entries).toEqual([
      { path: "/", lastmod: "2026-12-10" },
      { path: "/assuntos", lastmod: "2026-12-25" },
      { path: "/guia-cronograma-de-estudos-enem", lastmod: "2026-12-10" },
      { path: "/guia-timer-de-estudo", lastmod: "2026-12-11" },
      { path: "/materiais", lastmod: "2026-12-02" },
      { path: "/plano-de-estudos-enem", lastmod: "2026-12-17" },
      { path: "/premium", lastmod: "2026-12-09" },
    ]);
    const xml = sitemapXML("https://focli.com.br", entries);
    expect(xml).toContain("<loc>https://focli.com.br/</loc><lastmod>2026-12-10</lastmod>");
    expect(xml).toContain("<loc>https://focli.com.br/assuntos</loc><lastmod>2026-12-25</lastmod>");
    expect(xml).toContain("<loc>https://focli.com.br/premium</loc><lastmod>2026-12-09</lastmod>");
    expect(xml).toContain(
      "<loc>https://focli.com.br/guia-timer-de-estudo</loc><lastmod>2026-12-11</lastmod>",
    );
    expect(xml).toContain(
      "<loc>https://focli.com.br/guia-cronograma-de-estudos-enem</loc><lastmod>2026-12-10</lastmod>",
    );
    expect(xml).toContain("<loc>https://focli.com.br/materiais</loc><lastmod>2026-12-02</lastmod>");
    expect(xml).toContain(
      "<loc>https://focli.com.br/plano-de-estudos-enem</loc><lastmod>2026-12-17</lastmod>",
    );
  });

  it("allows discovery of the public guide with a self-referencing canonical", () => {
    expect(isIndexablePath("/guia-timer-de-estudo")).toBe(true);
    expect(pageSeo("/guia-timer-de-estudo").links).toEqual([
      { rel: "canonical", href: "https://focli.com.br/guia-timer-de-estudo" },
    ]);
  });

  it("allows discovery of the study plan with a self-referencing canonical", () => {
    expect(isIndexablePath("/plano-de-estudos-enem")).toBe(true);
    expect(pageSeo("/plano-de-estudos-enem").links).toEqual([
      { rel: "canonical", href: "https://focli.com.br/plano-de-estudos-enem" },
    ]);
  });

  it("allows discovery of the ENEM schedule guide with a self-referencing canonical", () => {
    expect(isIndexablePath("/guia-cronograma-de-estudos-enem")).toBe(true);
    expect(pageSeo("/guia-cronograma-de-estudos-enem").links).toEqual([
      { rel: "canonical", href: "https://focli.com.br/guia-cronograma-de-estudos-enem" },
    ]);
  });

  it("allows discovery of the study articles with self-referencing canonicals", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const staticPaths = sitemapStaticPaths(router);
    const entries = [...sitemapEntries(staticPaths), ...materiaisSitemapEntries()];
    const xml = sitemapXML("https://focli.com.br", entries);
    const urls = [...xml.matchAll(/<url>(.*?)<\/url>/g)].map((match) => match[1]);
    expect(urls).toEqual([
      "<loc>https://focli.com.br/</loc><lastmod>2026-12-10</lastmod>",
      "<loc>https://focli.com.br/assuntos</loc><lastmod>2026-12-25</lastmod>",
      "<loc>https://focli.com.br/guia-cronograma-de-estudos-enem</loc><lastmod>2026-12-10</lastmod>",
      "<loc>https://focli.com.br/guia-timer-de-estudo</loc><lastmod>2026-12-11</lastmod>",
      "<loc>https://focli.com.br/materiais</loc><lastmod>2026-12-02</lastmod>",
      "<loc>https://focli.com.br/plano-de-estudos-enem</loc><lastmod>2026-12-17</lastmod>",
      "<loc>https://focli.com.br/premium</loc><lastmod>2026-12-09</lastmod>",
      "<loc>https://focli.com.br/materiais/questoes-enem-com-gabarito</loc><lastmod>2026-12-12</lastmod>",
      "<loc>https://focli.com.br/materiais/caderno-de-erros-enem</loc><lastmod>2026-12-12</lastmod>",
      "<loc>https://focli.com.br/materiais/como-estudar-por-questoes-enem</loc><lastmod>2026-12-12</lastmod>",
      "<loc>https://focli.com.br/materiais/melhor-site-questoes-enem</loc><lastmod>2026-12-22</lastmod>",
    ]);
    expect(urls).toHaveLength(11);
    expect(urls.every((url) => url?.includes("<lastmod>"))).toBe(true);
    for (const entry of materiaisSitemapEntries()) {
      expect(isIndexablePath(entry.path)).toBe(true);
      expect(pageSeo(entry.path).links).toEqual([
        { rel: "canonical", href: `https://focli.com.br${entry.path}` },
      ]);
      expect(JSON.stringify(pageSeo(entry.path).meta)).not.toContain("noindex");
      expect(staticPaths).not.toContain(entry.path);
      expect(xml).toContain(
        `<loc>https://focli.com.br${entry.path}</loc><lastmod>${entry.lastmod}</lastmod>`,
      );
    }
  });

  it("exposes the 14 subject hubs and 1,000 ENEM topic pages in the sitemap with valid canonicals", () => {
    const dynamicAssuntos = assuntosSitemapEntries();
    expect(dynamicAssuntos).toHaveLength(1014);
    const fullXml = sitemapXML("https://focli.com.br", dynamicAssuntos);
    expect(fullXml).toContain(
      "<loc>https://focli.com.br/assuntos/materia/matematica</loc><lastmod>2026-12-25</lastmod>",
    );
    expect(fullXml).toContain(
      "<loc>https://focli.com.br/assuntos/porcentagem</loc><lastmod>2026-12-25</lastmod>",
    );
    for (const entry of [
      dynamicAssuntos[0]!,
      dynamicAssuntos[13]!,
      dynamicAssuntos[14]!,
      dynamicAssuntos[dynamicAssuntos.length - 1]!,
    ]) {
      expect(isIndexablePath(entry.path)).toBe(true);
      expect(pageSeo(entry.path).links).toEqual([
        { rel: "canonical", href: `https://focli.com.br${entry.path}` },
      ]);
      expect(JSON.stringify(pageSeo(entry.path).meta)).not.toContain("noindex");
    }
    expect(isIndexablePath("/assuntos/materia")).toBe(false);
    expect(isIndexablePath("/assuntos/materia/invalida")).toBe(false);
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
