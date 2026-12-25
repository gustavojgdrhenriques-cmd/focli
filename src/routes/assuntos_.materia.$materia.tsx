import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Chip } from "@/components/enem/ui";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getAssuntoSubjectPage } from "@/lib/assuntos.functions";
import {
  assuntoSubjectPath,
  assuntoSubjectStructuredData,
  type AssuntoSubjectPageData,
} from "@/lib/assuntos/types";
import { pageSeo } from "@/lib/seo";

// Curated pilot stays out of sitemap.xml and keeps noindex, follow until manually promoted.
export const Route = createFileRoute("/assuntos_/materia/$materia")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    if (!/^[a-z0-9-]+$/.test(params.materia) || params.materia.length > 60) throw notFound();
    const data = await getAssuntoSubjectPage({ data: { slug: params.materia } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => (loaderData ? subjectHead(loaderData) : { meta: [] }),
  component: AssuntoSubjectPage,
});

function subjectHead(data: AssuntoSubjectPageData) {
  const path = assuntoSubjectPath(data.subject.subjectSlug);
  const title = `${data.subject.subject} no ENEM: guias revisados | Focli`;
  const description = data.subject.summary;
  const structured = assuntoSubjectStructuredData(data);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      ...pageSeo(path).meta,
    ],
    links: pageSeo(path).links,
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(structured.collection) },
      { type: "application/ld+json", children: JSON.stringify(structured.itemList) },
      { type: "application/ld+json", children: JSON.stringify(structured.breadcrumb) },
    ],
  };
}

function AssuntoSubjectPage() {
  const data = Route.useLoaderData();
  const { subject } = data;
  return (
    <div className="enem-shell min-h-dvh">
      <SiteHeader />
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl space-y-8 px-4 pb-16 pt-6 sm:px-6 sm:pt-10"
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
                Assuntos do ENEM
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="font-semibold text-foreground">
              {subject.subject}
            </li>
          </ol>
        </nav>

        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Chip>{subject.area}</Chip>
            <span className="text-xs font-semibold text-[var(--enem-muted)]">
              {subject.count} {subject.count === 1 ? "guia revisado" : "guias revisados"} ·{" "}
              {subject.day}º dia do ENEM
            </span>
          </div>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            {subject.subject} no ENEM
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-[var(--enem-muted)]">
            {subject.summary}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/questoes" search={{ area: subject.area }} className="enem-button">
              Praticar questões de {subject.area} <ArrowRight size={16} aria-hidden />
            </Link>
            <Link to="/assuntos" className="enem-button enem-button-secondary">
              Ver todas as 14 matérias
            </Link>
          </div>
        </header>

        <div className="space-y-8">
          {data.clusters.map((cluster) => (
            <section key={cluster.eixo} className="space-y-3">
              <div className="space-y-1">
                <p className="enem-kicker">{cluster.competency}</p>
                <h2 className="font-display text-2xl font-semibold tracking-[-0.03em]">
                  {cluster.eixo}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--enem-muted)]">
                  {cluster.enemPattern}
                </p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {cluster.topics.map((topic) => (
                  <li key={topic.slug}>
                    <Link
                      to="/assuntos/$slug"
                      params={{ slug: topic.slug }}
                      className="enem-card enem-hub-card flex h-full flex-col gap-1.5 p-4"
                    >
                      <span className="font-display text-base font-semibold tracking-[-0.02em]">
                        {topic.name}
                      </span>
                      <span className="text-sm leading-relaxed text-[var(--enem-muted)]">
                        {topic.description}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section
          aria-labelledby="outras-materias"
          className="space-y-3 border-t border-border pt-6"
        >
          <h2
            id="outras-materias"
            className="font-display text-xl font-semibold tracking-[-0.03em]"
          >
            Outras matérias do ENEM
          </h2>
          <ul className="flex flex-wrap gap-2">
            {data.otherSubjects.map((other) => (
              <li key={other.subjectSlug}>
                <Link
                  to="/assuntos/materia/$materia"
                  params={{ materia: other.subjectSlug }}
                  className="enem-filter-pill inline-flex items-center"
                >
                  {other.subject} ({other.count})
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-sm text-[var(--enem-muted)]">
        Focli · Uma tarefa por vez.
      </footer>
    </div>
  );
}
