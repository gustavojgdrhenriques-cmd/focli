import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  HeadContent,
  isNotFound,
  RouterContextProvider,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-start")>();
  return {
    ...actual,
    createServerFn: () => {
      let validate = (input: unknown) => input;
      const chain = {
        middleware: () => chain,
        inputValidator: (fn: typeof validate) => {
          validate = fn;
          return chain;
        },
        handler: (fn: (args: { data: unknown }) => unknown) => async (args?: { data?: unknown }) =>
          fn({ data: validate(args?.data) }),
      };
      return chain;
    },
  };
});

import {
  assuntosSitemapEntries,
  loadAssuntoPage,
  loadAssuntoSubject,
  loadAssuntosHub,
} from "@/lib/assuntos/loader.server";
import { getAssuntoPage } from "@/lib/assuntos.functions";
import { ASSUNTOS_SUBJECT_SLUGS } from "@/lib/seo";
import { routeTree } from "@/routeTree.gen";

const CONTENT_DIR = resolve(process.cwd(), "src/content/assuntos");
const LLMS_TXT_PATH = resolve(process.cwd(), "public/llms.txt");

function listMarkdownFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) out.push(...listMarkdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".md")) out.push(full);
  }
  return out.sort();
}

async function loadRouter(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient() },
  });
  let caughtNotFound = false;
  try {
    await router.load();
  } catch (error) {
    if (isNotFound(error)) caughtNotFound = true;
    else throw error;
  }
  const hasNotFound =
    caughtNotFound ||
    router.state.matches.some((match) => isNotFound(match.error) || match.status === "notFound");
  return { router, caughtNotFound: hasNotFound };
}

function readHeadJsonLd(router: Awaited<ReturnType<typeof loadRouter>>["router"]) {
  const head = renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <HeadContent />
    </RouterContextProvider>,
  );
  const scripts = [...head.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1] ?? "{}") as Record<string, unknown>,
  );
  return { head, scripts };
}

describe("1,000 SEO/AEO topic markdown corpus", () => {
  it("contains exactly 1,000 markdown files across all 14 subjects matching runtime output byte-for-byte", () => {
    const files = listMarkdownFiles(CONTENT_DIR);
    expect(files).toHaveLength(1000);

    const subjectDirs = readdirSync(CONTENT_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    expect(subjectDirs).toEqual([...ASSUNTOS_SUBJECT_SLUGS].sort());

    const perSubjectCounts = new Map<string, number>();
    const seenSlugs = new Set<string>();

    for (const filePath of files) {
      const raw = readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
      const match = /^---\n([\s\S]*?)\n---\n\n([\s\S]*)$/.exec(raw);
      expect(match, `Missing frontmatter in ${filePath}`).not.toBeNull();
      const frontmatter = match![1]!;
      const fileBody = match![2]!.trimEnd();
      const slugMatch = /^slug: "([^"]+)"$/m.exec(frontmatter);
      const subjectSlugMatch = /^subjectSlug: "([^"]+)"$/m.exec(frontmatter);
      expect(slugMatch?.[1]).toBeTruthy();
      expect(subjectSlugMatch?.[1]).toBeTruthy();

      const slug = slugMatch![1]!;
      const subjectSlug = subjectSlugMatch![1]!;
      expect(seenSlugs.has(slug)).toBe(false);
      seenSlugs.add(slug);
      perSubjectCounts.set(subjectSlug, (perSubjectCounts.get(subjectSlug) ?? 0) + 1);

      const runtime = loadAssuntoPage(slug);
      expect(runtime, `Missing runtime record for ${slug}`).not.toBeNull();
      expect(runtime!.body).toBe(fileBody);
      expect(runtime!.faq).toHaveLength(3);
      for (const [q, a] of runtime!.faq) {
        expect(q).not.toMatch(/[<>]/);
        expect(a).not.toMatch(/[<>]/);
      }
    }

    expect(seenSlugs.size).toBe(1000);
    for (const subjectSlug of ASSUNTOS_SUBJECT_SLUGS) {
      const count = perSubjectCounts.get(subjectSlug) ?? 0;
      expect(count).toBeGreaterThanOrEqual(71);
      expect(count).toBeLessThanOrEqual(72);
    }
  });

  it("publishes public/llms.txt indexing /assuntos, sitemap.xml, and all 14 subject hubs", () => {
    const llms = readFileSync(LLMS_TXT_PATH, "utf8");
    expect(llms).toContain("https://focli.com.br/assuntos");
    expect(llms).toContain("https://focli.com.br/sitemap.xml");
    expect(llms).toContain("1000");
    for (const subjectSlug of ASSUNTOS_SUBJECT_SLUGS) {
      expect(llms).toContain(`https://focli.com.br/assuntos/materia/${subjectSlug}`);
    }
  });

  it("emits 1,014 unique dynamic sitemap entries (14 subject hubs + 1,000 topics)", () => {
    const entries = assuntosSitemapEntries();
    expect(entries).toHaveLength(1014);
    const uniquePaths = new Set(entries.map((entry) => entry.path));
    expect(uniquePaths.size).toBe(1014);
    expect(entries.every((entry) => Boolean(entry.lastmod))).toBe(true);
  });

  it("rejects malformed slugs in server input validation", async () => {
    await expect(
      (getAssuntoPage as unknown as (args: { data: unknown }) => Promise<unknown>)({
        data: { slug: "../etc/passwd" },
      }),
    ).rejects.toThrow();
    await expect(
      (getAssuntoPage as unknown as (args: { data: unknown }) => Promise<unknown>)({
        data: { slug: "Porcentagem" },
      }),
    ).rejects.toThrow();
  });
});

describe("SEO & AEO routes for /assuntos", () => {
  afterEach(cleanup);

  it("renders /assuntos hub with all 14 subjects, pagination, canonical, and JSON-LD", async () => {
    const hub = loadAssuntosHub();
    expect(hub.totalTopics).toBe(1000);
    expect(hub.subjects).toHaveLength(14);
    expect(hub.topics).toHaveLength(48);

    const { router } = await loadRouter("/assuntos");
    render(<RouterProvider router={router} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Assuntos do ENEM por matéria",
    );
    expect(screen.getByRole("link", { name: /Matemática no ENEM/ })).toHaveAttribute(
      "href",
      "/assuntos/materia/matematica",
    );
    expect(screen.getByRole("link", { name: /Espanhol no ENEM/ })).toHaveAttribute(
      "href",
      "/assuntos/materia/espanhol",
    );

    const { head, scripts } = readHeadJsonLd(router);
    expect(head).toContain('<link rel="canonical" href="https://focli.com.br/assuntos"/>');
    expect(head).not.toContain("noindex");
    expect(scripts.map((item) => item["@type"])).toEqual([
      "CollectionPage",
      "ItemList",
      "BreadcrumbList",
    ]);
  });

  it("renders a subject hub with all its crawlable topic links and 404s on unknown subject", async () => {
    const subject = loadAssuntoSubject("matematica");
    expect(subject?.subject.count).toBe(72);

    const { router } = await loadRouter("/assuntos/materia/matematica");
    const { container } = render(<RouterProvider router={router} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Matemática no ENEM: 72 assuntos completos",
    );
    const topicLinks = [...container.querySelectorAll('a[href^="/assuntos/"]')].filter(
      (link) => !link.getAttribute("href")?.startsWith("/assuntos/materia/"),
    );
    expect(topicLinks).toHaveLength(72);

    const { head, scripts } = readHeadJsonLd(router);
    expect(head).toContain(
      '<link rel="canonical" href="https://focli.com.br/assuntos/materia/matematica"/>',
    );
    expect(head).not.toContain("noindex");
    expect(scripts.map((item) => item["@type"])).toEqual([
      "CollectionPage",
      "ItemList",
      "BreadcrumbList",
    ]);

    const missing = await loadRouter("/assuntos/materia/materia-inexistente");
    expect(missing.caughtNotFound).toBe(true);
  });

  for (const slug of [
    "porcentagem",
    "interpretacao-de-texto-e-ideia-central",
    "cadeias-e-teias-alimentares",
    "povos-indigenas-antes-de-1500",
  ]) {
    it(`renders /assuntos/${slug} with AEO answer, table, internal links, canonical, and 4 JSON-LD schemas`, async () => {
      const pageData = loadAssuntoPage(slug);
      expect(pageData).not.toBeNull();

      const { router } = await loadRouter(`/assuntos/${slug}`);
      const { container } = render(<RouterProvider router={router} />);

      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(pageData!.h1);
      expect(container.querySelector("blockquote")).toHaveTextContent(/Resposta rápida:/);
      const table = container.querySelector("table");
      expect(table).not.toBeNull();
      expect(table?.querySelectorAll("th[scope='col']").length).toBe(2);
      expect(container.querySelectorAll("ol li").length).toBeGreaterThanOrEqual(4);
      expect(
        container.querySelector(`a[href="/assuntos/materia/${pageData!.subjectSlug}"]`),
      ).not.toBeNull();
      expect(container.querySelector('a[href^="/questoes?area="]')).not.toBeNull();

      const { head, scripts } = readHeadJsonLd(router);
      expect(head).toContain(
        `<link rel="canonical" href="https://focli.com.br/assuntos/${slug}"/>`,
      );
      expect(head).not.toContain("noindex");
      expect(scripts.map((item) => item["@type"])).toEqual([
        "Article",
        "LearningResource",
        "BreadcrumbList",
        "FAQPage",
      ]);

      const faqScript = scripts.find((item) => item["@type"] === "FAQPage") as {
        mainEntity: { name: string; acceptedAnswer: { text: string } }[];
      };
      expect(faqScript.mainEntity).toHaveLength(3);
      for (const item of faqScript.mainEntity) {
        expect(container.textContent).toContain(item.name);
        expect(container.textContent).toContain(item.acceptedAnswer.text);
        expect(item.acceptedAnswer.text).not.toMatch(/[<>]/);
      }
    });
  }

  it("returns notFound for unknown or malformed topic slugs", async () => {
    const missing = await loadRouter("/assuntos/assunto-que-nao-existe");
    expect(missing.caughtNotFound).toBe(true);
    const malformed = await loadRouter("/assuntos/PORCENTAGEM");
    expect(malformed.caughtNotFound).toBe(true);
  });
});
