import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getAssuntoPage } from "@/lib/assuntos.functions";
import { assuntoPath, assuntoStructuredData, type AssuntoPageData } from "@/lib/assuntos/types";
import type { MateriaisArticle } from "@/lib/materiais-articles";
import { MateriaisMarkdown } from "@/lib/materiais-markdown";
import { pageSeo } from "@/lib/seo";

// Curated pilot pages stay out of sitemap.xml and keep noindex, follow until manually promoted.
export const Route = createFileRoute("/assuntos_/$slug")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    if (!/^[a-z0-9-]+$/.test(params.slug) || params.slug.length > 140) throw notFound();
    const topic = await getAssuntoPage({ data: { slug: params.slug } });
    if (!topic) throw notFound();
    return topic;
  },
  head: ({ loaderData }) => (loaderData ? assuntoHead(loaderData) : { meta: [] }),
  component: AssuntoDetailPage,
});

function assuntoHead(topic: AssuntoPageData) {
  const path = assuntoPath(topic.slug);
  const structured = assuntoStructuredData(topic);
  return {
    meta: [
      { title: topic.title },
      { name: "description", content: topic.description },
      { property: "og:title", content: topic.title },
      { property: "og:description", content: topic.description },
      { property: "og:type", content: "article" },
      { property: "article:section", content: topic.subject },
      { property: "article:published_time", content: topic.datePublished },
      { property: "article:modified_time", content: topic.dateModified },
      ...pageSeo(path).meta,
    ],
    links: pageSeo(path).links,
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(structured.article) },
      { type: "application/ld+json", children: JSON.stringify(structured.learningResource) },
      { type: "application/ld+json", children: JSON.stringify(structured.breadcrumb) },
      { type: "application/ld+json", children: JSON.stringify(structured.faq) },
    ],
  };
}

function AssuntoDetailPage() {
  const topic = Route.useLoaderData();
  const articleMeta: MateriaisArticle = {
    slug: topic.slug,
    title: topic.title,
    description: topic.description,
    h1: topic.h1,
    breadcrumb: topic.name,
    body: topic.body,
    datePublished: topic.datePublished,
    dateModified: topic.dateModified,
  };

  return (
    <div className="enem-shell min-h-dvh">
      <SiteHeader />
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-10"
      >
        <nav aria-label="Navegação estrutural" className="text-sm text-[var(--enem-muted)]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="enem-link font-semibold">
                Focli
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link to="/assuntos" className="enem-link font-semibold">
                Assuntos
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link
                to="/assuntos/materia/$materia"
                params={{ materia: topic.subjectSlug }}
                className="enem-link font-semibold"
              >
                {topic.subject}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="font-semibold text-foreground">
              {topic.name}
            </li>
          </ol>
        </nav>

        <div className="enem-card enem-article-card p-5 sm:p-8">
          <article className="space-y-8 text-base leading-relaxed text-muted-foreground sm:space-y-10">
            <MateriaisMarkdown
              source={topic.body}
              article={articleMeta}
              kicker={`${topic.area} · ${topic.subject} · ${topic.day}º dia`}
            />
          </article>
        </div>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-sm text-[var(--enem-muted)]">
        Focli · Uma tarefa por vez.
      </footer>
    </div>
  );
}
