import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bookmark, ExternalLink, FileText, Lightbulb, Search } from "lucide-react";
import { useRef, useState } from "react";
import { ExamLibrary } from "@/components/enem/ExamLibrary";
import { Chip } from "@/components/enem/ui";
import type { BankView } from "@/lib/enem/bank-view";
import { AREAS, SUBJECTS, type Area } from "@/lib/enem/catalog";
import {
  savedMaterialOwner,
  toggleSavedStudyMaterial,
  useSavedStudyMaterials,
} from "@/lib/enem/saved-study-materials";
import { createStudyPracticeView } from "@/lib/enem/study-material-practice";
import { useEnemMaterialPractice } from "@/lib/enem/use-enem-catalog";
import { filterStudyMaterials, STUDY_TIPS } from "@/lib/enem/study-materials";
import { MATERIAIS_ARTICLES } from "@/lib/materiais-articles";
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
  const { mode, session, startGuest } = useVolta();
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [notice, setNotice] = useState<{ owner: string; message: string; failed: boolean }>();
  const savedButton = useRef<HTMLButtonElement>(null);
  const owner = savedMaterialOwner(mode, session?.user.id);
  const saved = useSavedStudyMaterials(owner);
  const visibleNotice = notice?.owner === owner ? notice : undefined;
  const practiceMap = useEnemMaterialPractice();
  const practiceByUrl = new Map((practiceMap.data?.items ?? []).map((item) => [item.url, item]));
  const materials = filterStudyMaterials({ area, subject: materia, query }).filter(
    (item) => !savedOnly || saved.has(item.url),
  );

  function toggleSaved(item: (typeof materials)[number]) {
    if (!owner) return;
    const next = toggleSavedStudyMaterial(owner, item.url);
    setNotice({
      owner,
      failed: next === null,
      message:
        next === null
          ? "Não foi possível atualizar os salvos neste navegador. Tente novamente."
          : next
            ? "Material salvo. " + item.title
            : "Material removido dos salvos. " + item.title,
    });
    if (savedOnly && next === false) savedButton.current?.focus();
  }
  const tips = area ? STUDY_TIPS.filter((tip) => tip.area === area) : STUDY_TIPS;

  function openPractice(practiceArea: Area | undefined, view: BankView) {
    if (mode === "loading") return;
    if (mode === "none") startGuest({ origin: "/materiais" });
    void navigate({
      to: "/questoes",
      search: { area: practiceArea },
      state: { focliEnemBank: view },
    });
  }

  return (
    <div className="space-y-7 sm:space-y-9">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <header className="max-w-3xl space-y-2.5">
          <p className="enem-kicker">Biblioteca aberta</p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            Materiais de estudo
          </h1>
          <p className="leading-relaxed text-[var(--enem-muted)]">
            Escolha uma matéria, revise o conteúdo e coloque o que aprendeu em prática.
          </p>
        </header>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="enem-button"
            disabled={mode === "loading"}
            onClick={() => openPractice(area, createStudyPracticeView(area, materia))}
          >
            Praticar questões <ArrowRight size={16} aria-hidden />
          </button>
          <a
            href="#dicas"
            className="enem-link inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold"
          >
            <Lightbulb size={16} aria-hidden /> Ver dicas
          </a>
          <a
            href="#provas-e-gabaritos"
            className="enem-link inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold"
          >
            <FileText size={16} aria-hidden /> Provas e gabaritos
          </a>
        </div>
      </div>

      <section aria-labelledby="guias-da-focli" className="space-y-3">
        <h2 id="guias-da-focli" className="font-display text-2xl font-semibold tracking-[-0.03em]">
          Guias da Focli
        </h2>
        <ul className="grid gap-3 lg:grid-cols-3">
          {MATERIAIS_ARTICLES.map((article) => (
            <li key={article.slug}>
              <Link
                to="/materiais/$slug"
                params={{ slug: article.slug }}
                className="enem-card enem-hub-card flex h-full flex-col gap-2 p-4 sm:p-5"
              >
                <span className="font-display text-lg font-semibold tracking-[-0.03em]">
                  {article.h1}
                </span>
                <span className="text-sm leading-relaxed text-[var(--enem-muted)]">
                  {article.hubDescription ?? article.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="assuntos-por-materia" className="enem-card space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="enem-kicker">Piloto editorial · 14 matérias objetivas</p>
            <h2
              id="assuntos-por-materia"
              className="font-display text-xl font-semibold tracking-[-0.03em]"
            >
              Guias revisados de assuntos do ENEM
            </h2>
            <p className="text-sm leading-relaxed text-[var(--enem-muted)]">
              Seleção inicial com 14 guias revisados — um tema central por matéria objetiva, com
              exemplos resolvidos, pegadinhas comuns e link para o banco de questões.
            </p>
          </div>
          <Link to="/assuntos" className="enem-button shrink-0">
            Ver piloto de assuntos <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div role="group" aria-label="Exibição dos materiais" className="flex flex-wrap gap-2">
          <button
            type="button"
            className="enem-filter-pill"
            aria-pressed={!savedOnly}
            onClick={() => setSavedOnly(false)}
          >
            Todos
          </button>
          <button
            ref={savedButton}
            type="button"
            className="enem-filter-pill inline-flex items-center gap-2"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly(true)}
          >
            <Bookmark size={15} aria-hidden /> Salvos <span aria-hidden>({saved.size})</span>
          </button>
        </div>
        <p className="text-xs text-[var(--enem-muted)]">
          Os materiais ficam salvos neste navegador.
        </p>
        <p
          role="status"
          className={visibleNotice?.failed ? "w-full text-sm font-semibold" : "sr-only"}
        >
          {visibleNotice?.message}
        </p>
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
          <h2
            id="materiais-title"
            className="font-display text-2xl font-semibold tracking-[-0.03em]"
          >
            {savedOnly ? "Materiais salvos" : "Explore por assunto"}
          </h2>
          <p aria-live="polite" className="text-sm text-[var(--enem-muted)]">
            {materials.length} {materials.length === 1 ? "material" : "materiais"}
          </p>
        </div>
        {materials.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {materials.map((item) => {
              const practice = practiceByUrl.get(item.url);
              return (
                <li key={item.url} className="enem-card flex min-w-0 flex-col gap-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip>{item.subject}</Chip>
                    <span className="text-xs font-semibold text-[var(--enem-muted)]">
                      {item.format}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold tracking-[-0.03em] break-words">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-[var(--enem-muted)]">
                      {item.topic} · {item.provider}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--enem-muted)]">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="enem-link inline-flex min-h-11 w-fit items-center gap-2 text-sm font-bold"
                    >
                      Abrir material <span className="sr-only">{item.title} (nova aba)</span>
                      <ExternalLink size={15} aria-hidden />
                    </a>
                    <button
                      type="button"
                      disabled={!owner}
                      aria-label={"Salvar " + item.title}
                      aria-pressed={saved.has(item.url)}
                      onClick={() => toggleSaved(item)}
                      className="enem-filter-pill inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Bookmark
                        size={15}
                        fill={saved.has(item.url) ? "currentColor" : "none"}
                        aria-hidden
                      />
                      Salvar
                    </button>
                  </div>
                  {practice && (
                    <button
                      type="button"
                      className="enem-button enem-button-secondary w-full justify-between sm:w-fit"
                      disabled={mode === "loading"}
                      aria-label={practice.label + " · " + item.title}
                      onClick={() => openPractice(practice.area, practice.view)}
                    >
                      {practice.label} <ArrowRight size={15} aria-hidden />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="enem-card p-5">
            <p className="text-sm text-[var(--enem-muted)]">
              {savedOnly && !saved.size
                ? "Nenhum material salvo ainda. Escolha um recurso e use Salvar para voltar a ele depois."
                : "Nenhum material corresponde a esses filtros."}
            </p>
            <button
              type="button"
              className="enem-link mt-1 min-h-11 text-sm font-bold"
              onClick={() => {
                if (savedOnly && !saved.size) {
                  setSavedOnly(false);
                  return;
                }
                setQuery("");
                void changeFilters({
                  search: { area: undefined, materia: undefined },
                  replace: true,
                  resetScroll: false,
                });
              }}
            >
              {savedOnly && !saved.size ? "Ver todos os materiais" : "Limpar filtros"}
            </button>
          </div>
        )}
      </section>

      <ExamLibrary />

      <section id="dicas" aria-labelledby="dicas-title" className="space-y-4 scroll-mt-20">
        <h2
          id="dicas-title"
          className="flex items-center gap-2 font-display text-2xl font-semibold tracking-[-0.03em]"
        >
          <Lightbulb size={22} aria-hidden /> Dicas de estudo
        </h2>
        <ul className="grid gap-3 lg:grid-cols-2">
          {tips.map((tip) => (
            <li key={tip.area} className="enem-card space-y-2 p-4 sm:p-5">
              <p className="enem-kicker">{tip.area}</p>
              <h3 className="font-semibold">{tip.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--enem-muted)]">{tip.description}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          <Link
            to="/plano-de-estudos-enem"
            className="enem-link inline-flex min-h-11 items-center font-semibold"
          >
            Plano de estudos para o ENEM
          </Link>
        </p>
      </section>
    </div>
  );
}
