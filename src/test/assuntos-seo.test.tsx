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
  listCuratedAssuntos,
  loadAssuntoPage,
  loadAssuntoSubject,
  loadAssuntosHub,
} from "@/lib/assuntos/loader.server";
import { ASSUNTOS_SUBJECT_SLUGS } from "@/lib/assuntos/types";
import { getAssuntoPage } from "@/lib/assuntos.functions";
import { sitemapStaticPaths } from "@/lib/sitemap";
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

describe("Curated 14-topic ENEM pilot (noindex, zero Redação, zero template spam)", () => {
  it("keeps exactly 14 hand-written markdown files (1 per subject) with clean Portuguese and Plus attribution", () => {
    const files = listMarkdownFiles(CONTENT_DIR);
    expect(files).toHaveLength(14);

    const subjectDirs = readdirSync(CONTENT_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    expect(subjectDirs).toEqual([...ASSUNTOS_SUBJECT_SLUGS].sort());

    const curated = listCuratedAssuntos();
    expect(curated).toHaveLength(14);

    for (const summary of curated) {
      const page = loadAssuntoPage(summary.slug);
      expect(page).not.toBeNull();
      const { title, h1, description, body, faq } = page!;

      // No duplicated "no ENEM" in titles or H1s
      expect((title.match(/no ENEM/gi) ?? []).length).toBeLessThanOrEqual(1);
      expect((h1.match(/no ENEM/gi) ?? []).length).toBeLessThanOrEqual(1);

      // No Redação content anywhere
      expect(`${title}\n${h1}\n${description}\n${body}`).not.toMatch(/reda[cç][aã]o/i);

      // No agreement defects from old template ("é cobrado")
      expect(body).not.toMatch(/\bé cobrado\b/i);

      // Every mention of Caderno de Erros explicitly notes Focli Plus
      for (const line of body.split("\n")) {
        if (/caderno de erros/i.test(line)) {
          expect(line).toMatch(/Focli Plus/i);
        }
      }

      // Clean plain-text FAQ (3 items, no angle brackets)
      expect(faq).toHaveLength(3);
      for (const [q, a] of faq) {
        expect(q).not.toMatch(/[<>]/);
        expect(a).not.toMatch(/[<>]/);
      }
    }
  });

  it("keeps public/llms.txt free of Redação, removed timer guide, and unverified 1000-page claims", () => {
    const llms = readFileSync(LLMS_TXT_PATH, "utf8");
    expect(llms).toContain("https://focli.com.br/sitemap.xml");
    expect(llms).toContain("Caderno de Erros exclusivo do Focli Plus");
    expect(llms).not.toContain("/guia-timer-de-estudo");
    expect(llms).not.toMatch(/reda[cç][aã]o/i);
    expect(llms).not.toContain("1000");
  });

  it("keeps all /assuntos routes out of sitemap.xml", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const staticPaths = sitemapStaticPaths(router);
    expect(staticPaths.some((path) => path.startsWith("/assuntos"))).toBe(false);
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

describe("Curated /assuntos routes (noindex, follow + structured data)", () => {
  afterEach(cleanup);

  it("renders /assuntos hub with 14 subjects, noindex, and JSON-LD", async () => {
    const hub = loadAssuntosHub();
    expect(hub.totalTopics).toBe(14);
    expect(hub.subjects).toHaveLength(14);

    const { router } = await loadRouter("/assuntos");
    render(<RouterProvider router={router} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Assuntos do ENEM por matéria",
    );

    const { head, scripts } = readHeadJsonLd(router);
    expect(head).toContain('<meta name="robots" content="noindex, follow"/>');
    expect(head).toContain('<link rel="canonical" href="https://focli.com.br/assuntos"/>');
    expect(scripts.map((item) => item["@type"])).toEqual([
      "CollectionPage",
      "ItemList",
      "BreadcrumbList",
    ]);
  });

  it("renders a subject page with noindex and 404s on unknown subject", async () => {
    const subject = loadAssuntoSubject("matematica");
    expect(subject?.subject.count).toBe(1);

    const { router } = await loadRouter("/assuntos/materia/matematica");
    render(<RouterProvider router={router} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Matemática no ENEM");

    const { head, scripts } = readHeadJsonLd(router);
    expect(head).toContain('<meta name="robots" content="noindex, follow"/>');
    expect(head).toContain(
      '<link rel="canonical" href="https://focli.com.br/assuntos/materia/matematica"/>',
    );
    expect(scripts.map((item) => item["@type"])).toEqual([
      "CollectionPage",
      "ItemList",
      "BreadcrumbList",
    ]);

    const missing = await loadRouter("/assuntos/materia/materia-inexistente");
    expect(missing.caughtNotFound).toBe(true);
  });

  for (const slug of [
    "porcentagem-e-fatores-multiplicativos",
    "variacao-linguistica-e-adequacao",
    "ecologia-cadeias-alimentares-e-fluxo-de-energia",
    "era-vargas-trabalho-e-estado-novo",
  ]) {
    it(`renders /assuntos/${slug} with noindex, AEO answer, table, and 4 JSON-LD schemas`, async () => {
      const pageData = loadAssuntoPage(slug);
      expect(pageData).not.toBeNull();

      const { router } = await loadRouter(`/assuntos/${slug}`);
      const { container } = render(<RouterProvider router={router} />);

      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(pageData!.h1);
      expect(container.querySelector("blockquote")).toHaveTextContent(/Resposta rápida:/);
      expect(container.querySelector("table")).not.toBeNull();

      const { head, scripts } = readHeadJsonLd(router);
      expect(head).toContain('<meta name="robots" content="noindex, follow"/>');
      expect(head).toContain(
        `<link rel="canonical" href="https://focli.com.br/assuntos/${slug}"/>`,
      );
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
