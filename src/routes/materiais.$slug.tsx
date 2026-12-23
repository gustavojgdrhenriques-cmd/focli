import { createFileRoute, notFound } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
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
      <SiteHeader />
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-10"
      >
        <div className="enem-card enem-article-card p-5 sm:p-8">
          <article className="space-y-8 text-base leading-relaxed text-muted-foreground sm:space-y-10">
            <MateriaisMarkdown source={article.body} article={article} />
          </article>
        </div>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-sm text-[var(--enem-muted)]">
        Focli · Uma tarefa por vez.
      </footer>
    </div>
  );
}
