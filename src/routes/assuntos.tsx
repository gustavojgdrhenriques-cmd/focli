import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Chip } from "@/components/enem/ui";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getAssuntosHub } from "@/lib/assuntos.functions";
import {
  ASSUNTOS_SUBJECT_SLUGS,
  assuntosHubStructuredData,
  type AssuntoHubData,
} from "@/lib/assuntos/types";
import { AREAS, type Area } from "@/lib/enem/catalog";
import { pageSeo } from "@/lib/seo";

const TITLE = "Assuntos do ENEM por matéria (piloto curado) — Focli";
const DESCRIPTION =
  "Seleção piloto de 14 guias revisados de assuntos do ENEM — um tema essencial por matéria objetiva, com exemplos resolvidos e questões.";

type AssuntosSearch = {
  area?: Area | undefined;
  materia?: string | undefined;
  q?: string | undefined;
  pagina?: number | undefined;
};

const VALID_SUBJECTS = new Set<string>(ASSUNTOS_SUBJECT_SLUGS);

// Curated pilot stays out of sitemap.xml and keeps noindex, follow until manually promoted.
export const Route = createFileRoute("/assuntos")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): AssuntosSearch => {
    const area = AREAS.find((value) => value === search["area"]);
    const rawMateria = typeof search["materia"] === "string" ? search["materia"] : undefined;
    const materia = rawMateria && VALID_SUBJECTS.has(rawMateria) ? rawMateria : undefined;
    const rawQuery = typeof search["q"] === "string" ? search["q"].trim().slice(0, 120) : undefined;
    const q = rawQuery || undefined;
    const rawPage = Number(search["pagina"]);
    const pagina = Number.isInteger(rawPage) && rawPage > 1 && rawPage <= 200 ? rawPage : undefined;
    return { area, materia, q, pagina };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => getAssuntosHub({ data: deps }),
  head: ({ loaderData }) => hubHead(loaderData),
  component: AssuntosHubPage,
});

function hubHead(data?: AssuntoHubData) {
  const structured = data ? assuntosHubStructuredData(data.subjects, data.totalTopics) : null;
  return {
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      ...pageSeo("/assuntos").meta,
    ],
    links: pageSeo("/assuntos").links,
    scripts: structured
      ? [
          { type: "application/ld+json", children: JSON.stringify(structured.collection) },
          { type: "application/ld+json", children: JSON.stringify(structured.itemList) },
          { type: "application/ld+json", children: JSON.stringify(structured.breadcrumb) },
        ]
      : [],
  };
}

function AssuntosHubPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [draftQuery, setDraftQuery] = useState(search.q ?? "");

  function applySearch(next: Partial<AssuntosSearch>) {
    void navigate({
      search: {
        area: "area" in next ? next.area : search.area,
        materia: "materia" in next ? next.materia : search.materia,
        q: "q" in next ? next.q : search.q,
        pagina: "pagina" in next ? next.pagina : undefined,
      },
      replace: true,
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applySearch({ q: draftQuery.trim() || undefined, pagina: undefined });
  }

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
            <li aria-current="page" className="font-semibold text-foreground">
              Assuntos do ENEM
            </li>
          </ol>
        </nav>

        <header className="space-y-3">
          <p className="enem-kicker">Piloto editorial · {data.totalTopics} guias revisados</p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            Assuntos do ENEM por matéria
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-[var(--enem-muted)]">
            Seleção inicial com {data.totalTopics} guias revisados — um tema central por matéria nas
            14 disciplinas objetivas do ENEM, com exemplos comentados, pegadinhas recorrentes e link
            direto para praticar no banco de questões.
          </p>
        </header>

        <section aria-labelledby="materias-grid" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="materias-grid"
              className="font-display text-2xl font-semibold tracking-[-0.03em]"
            >
              Explorar por matéria (14 matérias)
            </h2>
            <span className="text-sm text-[var(--enem-muted)]">
              4 áreas do conhecimento · 1º e 2º dia
            </span>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.subjects.map((subject) => (
              <li key={subject.subjectSlug}>
                <Link
                  to="/assuntos/materia/$materia"
                  params={{ materia: subject.subjectSlug }}
                  className="enem-card enem-hub-card flex h-full flex-col gap-2 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Chip>{subject.area}</Chip>
                    <span className="text-xs font-semibold text-[var(--enem-muted)]">
                      {subject.count} {subject.count === 1 ? "guia" : "guias"} · {subject.day}º dia
                    </span>
                  </div>
                  <span className="font-display text-lg font-semibold tracking-[-0.03em]">
                    {subject.subject} no ENEM
                  </span>
                  <span className="text-sm leading-relaxed text-[var(--enem-muted)]">
                    {subject.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="indice-assuntos" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="indice-assuntos"
              className="flex items-center gap-2 font-display text-2xl font-semibold tracking-[-0.03em]"
            >
              <BookOpen size={22} aria-hidden /> Índice completo de assuntos
            </h2>
            <p aria-live="polite" className="text-sm text-[var(--enem-muted)]">
              {data.filteredTotal} {data.filteredTotal === 1 ? "assunto" : "assuntos"} · página{" "}
              {data.page} de {data.totalPages}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="enem-card grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.5fr_1fr_1fr_auto]"
          >
            <label className="enem-filter sm:col-span-2 lg:col-span-1">
              Buscar assunto
              <span className="relative block">
                <Search
                  size={16}
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                />
                <input
                  type="search"
                  value={draftQuery}
                  onChange={(event) => setDraftQuery(event.target.value)}
                  placeholder="Ex.: porcentagem, ecologia, Era Vargas"
                  className="enem-input enem-input-with-icon w-full"
                />
              </span>
            </label>

            <label className="enem-filter">
              Área
              <select
                value={search.area ?? ""}
                onChange={(event) => {
                  const nextArea = AREAS.find((value) => value === event.target.value);
                  applySearch({ area: nextArea, materia: undefined, pagina: undefined });
                }}
              >
                <option value="">Todas as áreas</option>
                {AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </label>

            <label className="enem-filter">
              Matéria
              <select
                value={search.materia ?? ""}
                onChange={(event) => {
                  const value = event.target.value || undefined;
                  applySearch({ materia: value, pagina: undefined });
                }}
              >
                <option value="">Todas as matérias</option>
                {data.subjects
                  .filter((subject) => !search.area || subject.area === search.area)
                  .map((subject) => (
                    <option key={subject.subjectSlug} value={subject.subjectSlug}>
                      {subject.subject} ({subject.count})
                    </option>
                  ))}
              </select>
            </label>

            <div className="flex items-end">
              <button type="submit" className="enem-button w-full lg:w-auto">
                Filtrar
              </button>
            </div>
          </form>

          {data.topics.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.topics.map((topic) => (
                <li key={topic.slug}>
                  <Link
                    to="/assuntos/$slug"
                    params={{ slug: topic.slug }}
                    className="enem-card enem-hub-card flex h-full flex-col gap-2 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip>{topic.subject}</Chip>
                      <span className="text-xs text-[var(--enem-muted)]">{topic.eixo}</span>
                    </div>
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
          ) : (
            <div className="enem-card space-y-2 p-5">
              <p className="text-sm text-[var(--enem-muted)]">
                Nenhum assunto encontrado com esses filtros.
              </p>
              <button
                type="button"
                className="enem-link min-h-11 text-sm font-bold"
                onClick={() => {
                  setDraftQuery("");
                  applySearch({
                    area: undefined,
                    materia: undefined,
                    q: undefined,
                    pagina: undefined,
                  });
                }}
              >
                Limpar filtros
              </button>
            </div>
          )}

          {data.totalPages > 1 && (
            <nav aria-label="Paginação de assuntos" className="flex flex-wrap items-center gap-3">
              {data.page > 1 && (
                <Link
                  to="/assuntos"
                  search={{ ...search, pagina: data.page - 1 > 1 ? data.page - 1 : undefined }}
                  className="enem-button enem-button-secondary"
                >
                  Página anterior
                </Link>
              )}
              {data.page < data.totalPages && (
                <Link
                  to="/assuntos"
                  search={{ ...search, pagina: data.page + 1 }}
                  className="enem-button"
                >
                  Próxima página <ArrowRight size={15} aria-hidden />
                </Link>
              )}
            </nav>
          )}
        </section>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-sm text-[var(--enem-muted)]">
        Focli · Uma tarefa por vez.
      </footer>
    </div>
  );
}
