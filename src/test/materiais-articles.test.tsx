import { createHash } from "node:crypto";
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
import melhorSiteBody from "@/content/materiais/melhor-site-questoes-enem.md?raw";
import questoesBody from "@/content/materiais/questoes-enem-com-gabarito.md?raw";
import { MATERIAIS_ARTICLES } from "@/lib/materiais-articles";
import { MateriaisMarkdown } from "@/lib/materiais-markdown";
import { isIndexablePath, pageSeo } from "@/lib/seo";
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

const PILLAR_SLUGS = [
  "questoes-enem-com-gabarito",
  "caderno-de-erros-enem",
  "como-estudar-por-questoes-enem",
] as const;

const PILLAR_ARTICLE_HTML_SHA256 = {
  "questoes-enem-com-gabarito": "d0af979517917b3cc7ca06be9bbf0f862e3990e738ccee3a7f87b76d15598699",
  "caderno-de-erros-enem": "84f68c2dc6df07a5d9b73473465ba0fd368db10c9a4c99a1ef66f4bf0214ccb0",
  "como-estudar-por-questoes-enem":
    "68e4970d3baab0d0e345833c7225c1be1f1535a2237b7587850ad175e6fb8e2e",
} as const;

const PILLAR_HUB_COPY = {
  "questoes-enem-com-gabarito":
    "Resolva questões oficiais do ENEM com gabarito na hora, direto no navegador. Comece grátis com até 5 questões por dia e veja onde errou.",
  "caderno-de-erros-enem":
    "Veja o que é um caderno de erros, o que anotar em cada questão e como revisar. No Focli Plus, o Caderno de Erros reúne as questões que você errou.",
  "como-estudar-por-questoes-enem":
    "Aprenda a estudar por questões para o ENEM: como escolher o bloco, quando ver o gabarito e como usar os erros para decidir o que revisar.",
} as const;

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

function articleDateLabel(iso: string): string {
  const months = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ];
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return "";
  return `${Number(match[3])} de ${months[Number(match[2]) - 1]} de ${match[1]}`;
}

describe("Study article sources", () => {
  it("keeps date placeholders out of the raw articles", () => {
    for (const raw of [questoesBody, cadernoDeErrosBody, comoEstudarBody, melhorSiteBody]) {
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
    expect(router.matchRoutes("/materiais/melhor-site-questoes-enem").at(-1)?.routeId).toBe(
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
      expect(
        screen.getByText(new RegExp(`Publicado em ${articleDateLabel(article.datePublished)}`)),
      ).toBeInTheDocument();
      expect(
        screen.getByText(new RegExp(`Atualizado em ${articleDateLabel(article.dateModified)}`)),
      ).toBeInTheDocument();
      expect(container.textContent).not.toContain("[DATA");
      expect(screen.getByRole("link", { name: "Materiais" })).toHaveAttribute("href", "/materiais");

      const head = renderToStaticMarkup(
        <RouterContextProvider router={router}>
          <HeadContent />
        </RouterContextProvider>,
      );
      expect(head).toContain(`<title>${article.title}</title>`);
      expect(head).toContain(`content="${article.description}"`);
      expect(head).toContain('property="og:type" content="article"');
      expect(head).toContain(
        `rel="canonical" href="https://focli.com.br/materiais/${article.slug}"`,
      );
      expect(head).not.toContain("FAQPage");
      expect(head).not.toContain("[DATA");
      if (article.ogImage) {
        expect(head).toContain(`property="og:image" content="${article.ogImage}"`);
        expect(head).toContain(`name="twitter:image" content="${article.ogImage}"`);
      } else {
        expect(head).not.toContain("og:image");
        expect(head).not.toContain("twitter:image");
      }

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
      expect(articleSchema.datePublished).toBe(article.datePublished);
      expect(articleSchema.dateModified).toBe(article.dateModified);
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

describe("Melhor site de questões ENEM", () => {
  afterEach(cleanup);

  it("registers the approved metadata and keeps the page indexable", () => {
    const article = MATERIAIS_ARTICLES.find((item) => item.slug === "melhor-site-questoes-enem");
    expect(article).toMatchObject({
      title: "Melhor site de questões ENEM: o que comparar | Focli",
      description:
        "Melhor site de questões ENEM: compare origem, gabarito e acesso grátis. Na Focli: 3.100+ questões do Inep e 5 grátis por dia.",
      h1: "Melhor site de questões ENEM: como comparar e escolher",
      datePublished: "2026-12-22",
      dateModified: "2026-12-22",
      hubDescription:
        "Compare origem das questões, gabarito, acesso grátis e revisão de erros antes de escolher onde praticar.",
      ogImage: "https://focli.com.br/materiais/melhor-site-questoes-enem/og.png",
    });
    expect(isIndexablePath("/materiais/melhor-site-questoes-enem")).toBe(true);
    expect(JSON.stringify(pageSeo("/materiais/melhor-site-questoes-enem").meta)).not.toContain(
      "noindex",
    );
    expect(pageSeo("/materiais/melhor-site-questoes-enem").links).toEqual([
      {
        rel: "canonical",
        href: "https://focli.com.br/materiais/melhor-site-questoes-enem",
      },
    ]);
  });

  it("renders tables, screenshots, CTAs and FAQ without raw markdown markers", async () => {
    const article = MATERIAIS_ARTICLES.find((item) => item.slug === "melhor-site-questoes-enem");
    if (!article) throw new Error("missing article");
    expect(article.body).toContain("pode ganhar 1 mês grátis de Focli Plus");
    expect(article.body).not.toContain("Por Equipe Focli · Publicado em");

    const router = await loadRouter("/materiais/melhor-site-questoes-enem");
    const { container } = render(<RouterProvider router={router} />);
    const html = container.innerHTML;
    const tables = [...container.querySelectorAll("table")];
    expect(tables).toHaveLength(3);
    for (const table of tables) {
      expect(table.querySelector("thead")).not.toBeNull();
      const headers = [...table.querySelectorAll("th")];
      expect(headers.length).toBeGreaterThan(0);
      for (const header of headers) {
        expect(header).toHaveAttribute("scope", "col");
      }
    }
    const images = [...container.querySelectorAll("img")].filter(
      (image) => image.getAttribute("src") !== "/mascote-capivara.webp",
    );
    expect(images).toHaveLength(4);
    for (const image of images) {
      expect(image.getAttribute("alt")?.trim()).toBeTruthy();
      expect(image.getAttribute("width")).toBe("585");
      expect(image.getAttribute("height")).toBe("1266");
      expect(image).toHaveAttribute("loading", "lazy");
    }
    const ctas = [...container.querySelectorAll("a")].filter(
      (link) => link.getAttribute("href") === "/questoes?sessao=missao&origem=melhor-site",
    );
    expect(ctas).toHaveLength(3);
    expect(
      screen.getByRole("heading", { level: 4, name: "A Focli é grátis?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 4, name: "Preciso criar conta para usar a Focli?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 4, name: "Quantas questões a Focli tem?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 4, name: "O Caderno de Erros da Focli é grátis?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 4, name: "A Focli corrige redação?" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /plano de estudos/i }).length).toBeGreaterThan(0);
    expect(screen.getByText("Equipe Focli").tagName).toBe("EM");
    for (const marker of ["[PRINT", "[DATA", "[RESPOSTA", "####", "|---", "](/"]) {
      expect(html).not.toContain(marker);
      expect(container.textContent).not.toContain(marker);
    }
    expect(html).not.toContain("*Equipe Focli*");
  });
});

describe("Frozen pillar articles", () => {
  afterEach(cleanup);

  for (const slug of PILLAR_SLUGS) {
    it(`keeps ${slug} on the 2026-12-12 template without tables or screenshots`, async () => {
      const article = MATERIAIS_ARTICLES.find((item) => item.slug === slug);
      if (!article) throw new Error("missing pillar");
      expect(article.datePublished).toBe("2026-12-12");
      expect(article.dateModified).toBe("2026-12-12");
      expect(article.hubDescription).toBeUndefined();
      expect(article.ogImage).toBeUndefined();
      expect(article.description).toBe(PILLAR_HUB_COPY[slug]);

      const router = await loadRouter(`/materiais/${slug}`);
      const { container } = render(<RouterProvider router={router} />);
      expect(container.querySelectorAll("table")).toHaveLength(0);
      expect(
        [...container.querySelectorAll("article img")].filter(
          (image) => image.getAttribute("src") !== "/mascote-capivara.webp",
        ),
      ).toHaveLength(0);
      expect(screen.getByText(/Publicado em 12 de dezembro de 2026/)).toBeInTheDocument();
      const html = container.innerHTML;
      expect(html).toContain('href="/questoes?sessao=missao"');
      expect(html).not.toContain("origem=melhor-site");
      const articleHtml = container.querySelector("article")?.outerHTML ?? "";
      const normalized = articleHtml
        .replace(/id="_r_[^"]+"/g, 'id="RID"')
        .replace(/url\(#_r_[^)]+\)/g, "url(#RID)");
      expect(createHash("sha256").update(normalized).digest("hex")).toBe(
        PILLAR_ARTICLE_HTML_SHA256[slug],
      );
    });
  }
});

describe("Materiais hub", () => {
  afterEach(cleanup);

  it("shows four guide cards and keeps the three pillar descriptions", async () => {
    const router = await loadRouter("/materiais");
    render(<RouterProvider router={router} />);
    const guides = screen
      .getByRole("heading", { level: 2, name: "Guias da Focli" })
      .closest("section");
    if (!guides) throw new Error("missing hub section");
    const cards = [...guides.querySelectorAll("a")];
    expect(cards).toHaveLength(4);
    expect(cards.map((card) => card.getAttribute("href"))).toEqual([
      "/materiais/questoes-enem-com-gabarito",
      "/materiais/caderno-de-erros-enem",
      "/materiais/como-estudar-por-questoes-enem",
      "/materiais/melhor-site-questoes-enem",
    ]);
    expect(guides).toHaveTextContent(PILLAR_HUB_COPY["questoes-enem-com-gabarito"]);
    expect(guides).toHaveTextContent(PILLAR_HUB_COPY["caderno-de-erros-enem"]);
    expect(guides).toHaveTextContent(PILLAR_HUB_COPY["como-estudar-por-questoes-enem"]);
    expect(guides).toHaveTextContent(
      "Compare origem das questões, gabarito, acesso grátis e revisão de erros antes de escolher onde praticar.",
    );
    expect(guides).toHaveTextContent("Melhor site de questões ENEM: como comparar e escolher");
  });
});
