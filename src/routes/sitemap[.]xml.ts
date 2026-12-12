import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";

const BASE_URL = "https://focli.com.br";

// Last content commit on each route file. Fixed so a rebuild does not look like an edit.
const SITEMAP_LASTMOD: Record<string, string> = {
  "/": "2026-11-08",
  "/guia-cronograma-de-estudos-enem": "2026-12-10",
  "/guia-timer-de-estudo": "2026-12-11",
  "/materiais": "2026-12-02",
  "/premium": "2026-12-09",
};

export function sitemapEntries(paths: string[]): SitemapEntry[] {
  return paths.map((path) => {
    const lastmod = SITEMAP_LASTMOD[path];
    return lastmod ? { path, lastmod } : { path };
  });
}

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!BASE_URL) {
          return new Response("Sitemap domain not configured", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }
        const router = await getRouterInstance();
        const entries = sitemapEntries(sitemapStaticPaths(router));
        // Add queries for dynamic pages selected for SEO, using sitemapPathForLocation.
        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
