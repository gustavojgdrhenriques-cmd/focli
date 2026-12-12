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
import { afterEach, describe, expect, it } from "vitest";
import cadernoDeErrosBody from "@/content/materiais/caderno-de-erros-enem.md?raw";
import comoEstudarBody from "@/content/materiais/como-estudar-por-questoes-enem.md?raw";
import questoesBody from "@/content/materiais/questoes-enem-com-gabarito.md?raw";
import { MATERIAIS_ARTICLES } from "@/lib/materiais-articles";
import { MateriaisMarkdown } from "@/lib/materiais-markdown";
import { routeTree } from "@/routeTree.gen";

const FIXTURE = `
# Título de teste

> **Resposta rápida:** um recorte.

Parágrafo com **negrito** e [o timer](https://focli.com.br/guia-timer-de-estudo).

## Uma seção

### Um passo

- item um
- item **dois**

1. primeiro
2. segundo

[Praticar](https://focli.com.br/questoes?sessao=missao)

[Inep](https://www.gov.br/inep/pt-br/enem)

<script>alert(1)</script>

[clique](javascript:alert(1))
`;

function routerAt(path: string) {
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient() },
  });
}

async function loadRouter(path: string) {
  const router = routerAt(path);
  try {
    await router.load();
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }
  return router;
}

describe("Study article sources", () => {
  it("keeps date placeholders out of the raw articles", () => {
    for (const raw of [questoesBody, cadernoDeErrosBody, comoEstudarBody]) {
      expect(raw).not.toContain("[DATA");
    }
  });
});

describe("Study article markdown", () => {
  afterEach(cleanup);

  it("renders the constructs the articles use and drops date placeholders and raw HTML", async () => {
    const router = await loadRouter("/");
    const { container } = render(
      <RouterContextProvider router={router}>
        <MateriaisMarkdown source={FIXTURE} />
      </RouterContextProvider>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Título de teste" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Uma seção" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Um passo" })).toBeInTheDocument();
    expect(screen.getByText(/Publicado em 12 de dezembro de 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Atualizado em 12 de dezembro de 2026/)).toBeInTheDocument();
    expect(container.textContent).not.toContain("[DATA");
    expect(screen.getByText("negrito").tagName).toBe("STRONG");
    expect(screen.getByText("dois").closest("li")?.parentElement?.tagName).toBe("UL");
    expect(screen.getByText("primeiro").closest("ol")).not.toBeNull();
    expect(screen.getByRole("link", { name: "o timer" })).toHaveAttribute(
      "href",
      "/guia-timer-de-estudo",
    );
    expect(screen.getByRole("link", { name: "Praticar" })).toHaveAttribute(
      "href",
      "/questoes?sessao=missao",
    );
    expect(screen.getByRole("link", { name: "Inep" })).toHaveAttribute(
      "href",
      "https://www.gov.br/inep/pt-br/enem",
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain("<script>alert(1)</script>");
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
  });
});

describe("Study article pages", () => {
  afterEach(cleanup);

  it("keeps the library at /materiais and each article on its own route", () => {
    const router = routerAt("/materiais");
    expect(router.matchRoutes("/materiais").at(-1)?.routeId).toBe("/_volta/materiais");
    expect(router.matchRoutes("/materiais/questoes-enem-com-gabarito").at(-1)?.routeId).toBe(
      "/materiais/$slug",
    );
  });

  it("shows the not-found page for an unknown slug", async () => {
    const router = await loadRouter("/materiais/artigo-que-nao-existe");
    render(<RouterProvider router={router} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 1, name: /Questões do ENEM/ }),
    ).not.toBeInTheDocument();
    expect(router.state.matches.some((match) => isNotFound(match.error))).toBe(true);
  });

  for (const article of MATERIAIS_ARTICLES) {
    it(`renders ${article.slug} with its copy, canonical and JSON-LD`, async () => {
      expect(article.body).not.toContain("[DATA");

      const router = await loadRouter(`/materiais/${article.slug}`);
      const { container } = render(<RouterProvider router={router} />);
      expect(screen.getByRole("heading", { level: 1, name: article.h1 })).toBeInTheDocument();
      expect(screen.getByText(/Publicado em 12 de dezembro de 2026/)).toBeInTheDocument();
      expect(screen.getByText(/Atualizado em 12 de dezembro de 2026/)).toBeInTheDocument();
      expect(container.textContent).not.toContain("[DATA");
      expect(screen.getByRole("link", { name: "Materiais" })).toHaveAttribute("href", "/materiais");

      const head = renderToStaticMarkup(
        <RouterContextProvider router={router}>
          <HeadContent />
        </RouterContextProvider>,
      );
      expect(head).toContain(`<title>${article.title}</title>`);
      expect(head).toContain('property="og:type" content="article"');
      expect(head).toContain(
        `rel="canonical" href="https://focli.com.br/materiais/${article.slug}"`,
      );
      expect(head).not.toContain("FAQPage");
      expect(head).not.toContain("[DATA");

      const scripts = [
        ...head.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g),
      ].map((match) => JSON.parse(match[1] ?? "{}") as { "@type"?: string });
      const structured = scripts.map((script) => script["@type"]);
      expect(structured).toEqual(["Article", "BreadcrumbList"]);
      const articleSchema = scripts[0] as {
        headline?: string;
        datePublished?: string;
        dateModified?: string;
        author?: { name?: string };
        publisher?: { name?: string };
      };
      expect(articleSchema.headline).toBe(article.h1);
      expect(articleSchema.datePublished).toBe("2026-12-12");
      expect(articleSchema.dateModified).toBe("2026-12-12");
      expect(articleSchema.author?.name).toBe("Equipe Focli");
      expect(articleSchema.publisher?.name).toBe("Focli");
      const breadcrumb = scripts[1] as { itemListElement?: { name?: string; position?: number }[] };
      expect(breadcrumb.itemListElement?.map((item) => item.name)).toEqual([
        "Focli",
        "Materiais",
        article.breadcrumb,
      ]);
    });
  }
});
