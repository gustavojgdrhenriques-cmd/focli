import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { EnemBrand } from "@/components/enem/ui";
import {
  getMateriaisArticle,
  materiaisArticlePath,
  materiaisArticleStructuredData,
  type MateriaisArticle,
} from "@/lib/materiais-articles";
import { MateriaisMarkdown } from "@/lib/materiais-markdown";
import { pageSeo } from "@/lib/seo";

// $ routes are ignored by sitemapStaticPaths. Article URLs are added in the sitemap handler.
export const Route = createFileRoute("/materiais/$slug")({
  staticData: { sitemap: false },
  loader: ({ params }) => {
    const article = getMateriaisArticle(params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData }) => (loaderData ? articleHead(loaderData) : { meta: [] }),
  component: MaterialArticlePage,
});

function articleHead(article: MateriaisArticle) {
  const path = materiaisArticlePath(article.slug);
  const data = materiaisArticleStructuredData(article);
  return {
    meta: [
      { title: article.title },
      { name: "description", content: article.description },
      { property: "og:title", content: article.title },
      { property: "og:description", content: article.description },
      { property: "og:type", content: "article" },
      ...(article.ogImage
        ? [
            { property: "og:image", content: article.ogImage },
            { name: "twitter:image", content: article.ogImage },
          ]
        : []),
      ...pageSeo(path).meta,
    ],
    links: pageSeo(path).links,
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(data.article) },
      { type: "application/ld+json", children: JSON.stringify(data.breadcrumb) },
    ],
  };
}

function MaterialArticlePage() {
  const article = Route.useLoaderData();
  return (
    <div className="enem-shell min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
        <Link
          to="/"
          aria-label="Página inicial do Focli"
          className="inline-flex min-h-11 items-center"
        >
          <EnemBrand />
        </Link>
        <Link
          to="/materiais"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"
        >
          <ArrowLeft size={16} aria-hidden /> Materiais
        </Link>
      </header>
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-10"
      >
        <article className="space-y-8 text-base leading-relaxed text-muted-foreground sm:space-y-10">
          <MateriaisMarkdown source={article.body} article={article} />
        </article>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-sm text-muted-foreground">
        Focli · Uma tarefa por vez.
      </footer>
    </div>
  );
}
