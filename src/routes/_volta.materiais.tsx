import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, Lightbulb, Search } from "lucide-react";
import { useState } from "react";
import { Chip, EnemHeading } from "@/components/enem/ui";
import { AREAS, SUBJECTS, type Area } from "@/lib/enem/catalog";
import { filterStudyMaterials, STUDY_TIPS } from "@/lib/enem/study-materials";
import { pageSeo } from "@/lib/seo";
import { useVolta } from "@/lib/volta-store";

const TITLE = "Materiais de estudo para o ENEM — Focli";
const DESCRIPTION =
  "Encontre leituras, exercícios e aulas por matéria do ENEM. Explore quatro áreas de estudo e use dicas para orientar sua próxima prática.";
const allSubjects = Object.values(SUBJECTS).flat();
type LibrarySearch = { area?: Area | undefined; materia?: string | undefined };

export const Route = createFileRoute("/_volta/materiais")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): LibrarySearch => {
    const area = AREAS.find((value) => value === search["area"]);
    const materia = (area ? SUBJECTS[area] : allSubjects).find(
      (value) => value === search["materia"],
    );
    return { area, materia };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      ...pageSeo("/materiais").meta,
    ],
    links: pageSeo("/materiais").links,
  }),
  component: StudyLibrary,
});

function StudyLibrary() {
  const { area, materia } = Route.useSearch();
  const changeFilters = Route.useNavigate();
  const navigate = useNavigate();
  const { mode, startGuest } = useVolta();
  const [query, setQuery] = useState("");
  const materials = filterStudyMaterials({ area, subject: materia, query });
  const tips = area ? STUDY_TIPS.filter((tip) => tip.area === area) : STUDY_TIPS;

  function practiceArea() {
    if (mode === "loading") return;
    if (mode === "none") startGuest();
    void navigate({ to: "/questoes", search: { area } });
  }

  return (
    <div className="space-y-7 sm:space-y-9">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <EnemHeading
          label="Biblioteca aberta"
          title="Materiais de estudo"
          description="Escolha uma matéria, revise o conteúdo e coloque o que aprendeu em prática."
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="enem-button"
            disabled={mode === "loading"}
            onClick={practiceArea}
          >
            Praticar questões <ArrowRight size={16} aria-hidden />
          </button>
          <a
            href="#dicas"
            className="enem-link inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold"
          >
            <Lightbulb size={16} aria-hidden /> Ver dicas
          </a>
        </div>
      </div>

      <div className="enem-card grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.5fr_1fr_1fr]">
        <label className="enem-filter sm:col-span-2 lg:col-span-1">
          Buscar materiais
          <span className="relative block">
            <Search
              size={16}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ex.: porcentagem"
              className="enem-input enem-input-with-icon w-full"
            />
          </span>
        </label>
        <label className="enem-filter">
          Área
          <select
            value={area ?? ""}
            onChange={(event) => {
              const next = AREAS.find((value) => value === event.target.value);
              void changeFilters({
                search: { area: next, materia: undefined },
                replace: true,
                resetScroll: false,
              });
            }}
          >
            <option value="">Todas as áreas</option>
            {AREAS.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="enem-filter">
          Matéria
          <select
            value={materia ?? ""}
            onChange={(event) => {
              const next = event.target.value || undefined;
              void changeFilters({
                search: { area, materia: next },
                replace: true,
                resetScroll: false,
              });
            }}
          >
            <option value="">Todas as matérias</option>
            {(area ? SUBJECTS[area] : allSubjects).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>

      <section aria-labelledby="materiais-title" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="materiais-title" className="font-display text-2xl font-extrabold">
            Explore por assunto
          </h2>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {materials.length} {materials.length === 1 ? "material" : "materiais"}
          </p>
        </div>
        {materials.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {materials.map((item) => (
              <li key={item.url} className="enem-card flex min-w-0 flex-col gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip>{item.subject}</Chip>
                  <span className="text-xs font-semibold text-muted-foreground">{item.format}</span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-extrabold break-words">{item.title}</h3>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground">
                    {item.topic} · {item.provider}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="enem-link mt-auto inline-flex min-h-11 w-fit items-center gap-2 text-sm font-bold"
                >
                  Abrir material <span className="sr-only">{item.title} (nova aba)</span>{" "}
                  <ExternalLink size={15} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className="enem-card p-5">
            <p className="text-sm text-muted-foreground">
              Nenhum material corresponde a esses filtros.
            </p>
            <button
              type="button"
              className="enem-link mt-1 min-h-11 text-sm font-bold"
              onClick={() => {
                setQuery("");
                void changeFilters({
                  search: { area: undefined, materia: undefined },
                  replace: true,
                  resetScroll: false,
                });
              }}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>

      <section id="dicas" aria-labelledby="dicas-title" className="space-y-4 scroll-mt-20">
        <h2
          id="dicas-title"
          className="flex items-center gap-2 font-display text-2xl font-extrabold"
        >
          <Lightbulb size={22} aria-hidden /> Dicas de estudo
        </h2>
        <ul className="grid gap-3 lg:grid-cols-2">
          {tips.map((tip) => (
            <li key={tip.area} className="enem-card space-y-2 p-4 sm:p-5">
              <p className="enem-kicker">{tip.area}</p>
              <h3 className="font-bold">{tip.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{tip.description}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
