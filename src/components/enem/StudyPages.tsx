import { SupplementalQuestions } from "./SupplementalQuestions";
import { progressForMission } from "@/lib/enem/mission";
import { enemListQuestions } from "@/lib/enem-catalog.functions";
import {
  useEnemCatalogYears,
  useEnemMission,
  useEnemQuestionsByIds,
} from "@/lib/enem/use-enem-catalog";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check, Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { practiceStreak, summarizeErrors } from "@/lib/enem/attempts";
import type { BankView } from "@/lib/enem/bank-view";
import {
  AREAS,
  filterQuestionList,
  hasReviewedExplanation,
  isStyleQuestion,
  origin,
  type Filters,
} from "@/lib/enem/catalog";
import { practiceDay } from "@/lib/enem/contracts";
import { nextPendingReview, studyFromPendingErrors } from "@/lib/enem/review";
import { useSavedQuestions } from "@/lib/enem/saved-questions";
import { useVolta } from "@/lib/volta-store";
import { PracticeFeedback, usePractice, type PracticeSolution } from "./PracticeContext";
import { SaveQuestionButton } from "./SaveQuestionButton";
import { AreaProgressRail, Chip, FilterBar, PlusStudyCard, Solution } from "./ui";

const EMPTY_FILTERS: Filters = { query: "", area: "", subject: "", year: "", application: "" };
const BANK_PAGE_SIZE = 20;

export function Today() {
  const { attempts, source, ready, error, hasPlus } = usePractice();
  const missionQuery = useEnemMission(attempts, source, hasPlus);
  const progress = progressForMission(
    attempts,
    source,
    hasPlus,
    missionQuery.data?.questions ?? [],
  );
  const { mission } = progress;
  const exhausted = mission.length === 0;
  const missionAction = exhausted
    ? "Explorar banco"
    : progress.finished
      ? "Ver resumo da missão"
      : progress.limitReached
        ? "Ver prática de hoje"
        : progress.completed > 0
          ? "Continuar missão"
          : "Começar missão";
  const { state } = useVolta();
  const firstName = state.profile.display_name?.trim().split(/\s+/)[0];
  const streak = practiceStreak(attempts, new Date(), source);
  const now =
    source === "account" ? new Date(practiceDay(new Date(), source) + "T12:00:00") : new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const active = new Set(attempts.map((attempt) => practiceDay(new Date(attempt.at), source)));
  const week = ["S", "T", "Q", "Q", "S", "S", "D"].map((label, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return {
      label,
      key: practiceDay(date, "browser"),
      date: date.getDate(),
      practiced: active.has(practiceDay(date, "browser")),
    };
  });
  const weekCount = week.filter((day) => day.practiced).length;

  if (!ready || error || missionQuery.isPending) return <PracticeFeedback />;
  if (missionQuery.isError) {
    return (
      <p role="alert" className="text-sm">
        Não foi possível carregar a missão de hoje.
      </p>
    );
  }

  const answeredIds = new Set(progress.answered.map((attempt) => attempt.questionId));
  const todayTitle = exhausted
    ? "Você explorou o banco disponível"
    : progress.finished
      ? "Missão de hoje concluída"
      : progress.limitReached
        ? "Você já praticou hoje"
        : "Missão de hoje: 5 questões do ENEM em ~10 min";
  const todayDescription = exhausted
    ? "Você já respondeu às questões disponíveis. O banco continua em expansão."
    : progress.finished
      ? "Você concluiu a missão de hoje. Confira seu resumo."
      : progress.limitReached
        ? "Você atingiu o limite gratuito de 5 questões grátis por dia. Volte amanhã ou pratique mais com o Plus."
        : progress.completed > 0
          ? "Continue de onde parou. Uma questão por vez, com prova e gabarito do Inep."
          : "A missão abre no navegador, com referência de prova e gabarito do Inep. Para marcar a resposta e ver a correção, entre com uma conta gratuita.";

  return (
    <div className="enem-study-grid">
      <div className="min-w-0 space-y-6">
        <header className="max-w-xl space-y-3">
          <p className="enem-kicker">Rotina diária · ENEM</p>
          <h1 className="font-display text-[clamp(2rem,4.6vw,3.15rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance">
            {todayTitle}
          </h1>
          {firstName && (
            <p className="text-sm text-[var(--enem-muted)]">
              Oi, {firstName}. Sua missão já está pronta.
            </p>
          )}
          <p className="text-base leading-relaxed text-[var(--enem-muted)]">{todayDescription}</p>
        </header>
        <div className="flex flex-wrap gap-2">
          <Chip>5 questões grátis por dia</Chip>
          {!exhausted && !progress.finished && !progress.limitReached && <Chip>≈ 10 minutos</Chip>}
          <Chip>
            {streak} {streak === 1 ? "dia seguido" : "dias seguidos"}
          </Chip>
        </div>
        {!exhausted && (
          <div className="max-w-lg space-y-2">
            <p className="text-sm text-[var(--enem-muted)]">
              {progress.completed} de {mission.length} questões respondidas na missão
            </p>
            <progress
              className="enem-mission-progress"
              value={progress.completed}
              max={mission.length}
              aria-label="Progresso da missão diária"
            />
          </div>
        )}
        <div>
          <Link
            to="/questoes"
            search={exhausted ? {} : { sessao: "missao" }}
            className="enem-button w-full sm:w-fit"
          >
            {missionAction} <ArrowRight size={16} aria-hidden />
          </Link>
          <p className="mt-3 text-xs text-[var(--enem-muted)]">
            {source === "account"
              ? "A missão usa o dia de São Paulo da sua conta."
              : "Você pode abrir a missão no navegador. A correção pelo gabarito pede conta gratuita."}
          </p>
        </div>
        <ul className="space-y-2.5 border-t border-[var(--enem-line)] pt-6 text-sm leading-relaxed text-[var(--enem-muted)]">
          <li className="flex items-start gap-2.5">
            <Check size={16} className="mt-0.5 shrink-0 text-[var(--enem-progress)]" aria-hidden />
            <span>Questões selecionadas de edições recentes do ENEM</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Check size={16} className="mt-0.5 shrink-0 text-[var(--enem-progress)]" aria-hidden />
            <span>Gabarito oficial do Inep e estatísticas de acerto</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Check size={16} className="mt-0.5 shrink-0 text-[var(--enem-progress)]" aria-hidden />
            <span>Comentários disponíveis no Plus, depois de responder</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Check size={16} className="mt-0.5 shrink-0 text-[var(--enem-progress)]" aria-hidden />
            <span>Estudo focado, uma questão por vez</span>
          </li>
        </ul>
        <section className="enem-card space-y-3 p-5">
          <p className="enem-kicker">Constância, sem pressa</p>
          <h2 className="font-display text-xl font-semibold">Sua semana</h2>
          <ol aria-label="Dias de prática na semana" className="grid grid-cols-7 gap-1.5 py-1">
            {week.map((day) => (
              <li
                key={day.key}
                aria-label={day.key + (day.practiced ? " · praticou" : " · não praticou")}
                className="flex min-w-0 flex-col items-center gap-1.5 text-xs font-semibold text-muted-foreground"
              >
                {day.label}
                <span
                  className={`grid aspect-square w-full max-w-8 place-items-center rounded-full ${day.practiced ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                  aria-hidden
                >
                  {day.practiced ? <Check size={14} /> : day.date}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted-foreground">Meta da semana · {weekCount} de 5 dias</p>
          <progress
            className="enem-mission-progress"
            value={Math.min(weekCount, 5)}
            max={5}
            aria-label="Meta semanal"
          />
        </section>
      </div>
      <aside className="min-w-0 space-y-4">
        <section className="enem-card p-5 sm:p-6" aria-labelledby="hoje-mission-preview-title">
          <p className="enem-kicker">Preview da missão de hoje</p>
          <h2 id="hoje-mission-preview-title" className="sr-only">
            Questões da missão de hoje
          </h2>
          {exhausted ? (
            <p className="mt-4 text-sm text-[var(--enem-muted)]">
              Não há questões pendentes na missão de hoje.
            </p>
          ) : (
            <ol className="mt-4 divide-y divide-[var(--enem-line)]">
              {mission.map((question, index) => (
                <li key={question.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {String(index + 1).padStart(2, "0")} · {question.area} · ENEM {question.year}
                    </p>
                    <p className="mt-1 text-xs text-[var(--enem-muted)]">
                      [{question.booklet} · Q. {question.number}]
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[var(--enem-muted)]">
                    {answeredIds.has(question.id) ? "Respondida" : "Disponível"}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <AreaProgressRail />
        <PlusStudyCard />
      </aside>
    </div>
  );
}

export function Bank({
  view,
  onViewChange,
}: {
  view: BankView;
  onViewChange: (next: BankView) => void;
}) {
  const { owner, attempts, ready, error } = usePractice();
  const savedQuestions = useSavedQuestions(owner);
  const savedFilter = useRef<HTMLInputElement>(null);
  const { filters, day, status, inAppPrompt, savedOnly, page } = view;
  const savedIds = [...savedQuestions];
  const latest = new Map(attempts.map((attempt) => [attempt.questionId, attempt]));
  const list = useQuery({
    queryKey: [
      "enem-bank",
      filters,
      day,
      status,
      inAppPrompt,
      savedOnly,
      page,
      savedIds.join("|"),
      attempts.map((attempt) => attempt.questionId).join("|"),
    ],
    enabled: ready && !error && (!savedOnly || savedIds.length > 0),
    placeholderData: (previous) => (savedOnly ? undefined : previous),
    queryFn: () =>
      enemListQuestions({
        data: {
          area: filters.area,
          year: filters.year,
          subject: filters.subject,
          query: filters.query,
          commented: filters.commented,
          application: filters.application,
          day,
          promptOnly: inAppPrompt,
          status: status === "new" || status === "answered" ? status : "",
          answeredIds: [...new Set(attempts.map((attempt) => attempt.questionId))].slice(0, 4000),
          ...(savedOnly ? { ids: savedIds } : {}),
          page,
          limit: BANK_PAGE_SIZE,
        },
      }),
  });

  if (!ready || error || (list.isPending && list.fetchStatus !== "idle"))
    return <PracticeFeedback />;
  if (list.isError) {
    return (
      <p role="alert" className="text-sm">
        Não foi possível carregar o banco de questões.
      </p>
    );
  }

  const results = list.data?.items ?? [];
  const pages = list.data?.totalPages ?? 1;
  const currentPage = list.data?.page ?? 1;
  const visibleResults = results;
  const years = (list.data?.years ?? []).filter((year) => year > 0);
  const onlyStyle = filters.application === "Estilo ENEM";
  const onlyOfficial =
    (filters.application !== "" && filters.application !== "Estilo ENEM") || filters.year !== "";
  const bankKicker = onlyStyle
    ? "Questões inéditas · Focli"
    : onlyOfficial
      ? "Banco oficial / Inep"
      : "Provas oficiais do Inep + inéditas estilo ENEM";
  const bankHeading = onlyStyle
    ? "Questões inéditas estilo ENEM"
    : onlyOfficial
      ? "Banco de questões oficiais do ENEM"
      : "Banco de questões do ENEM";
  return (
    <div className="enem-study-grid">
      <div className="min-w-0 space-y-5">
        <header className="max-w-3xl space-y-2.5">
          <p className="enem-kicker">{bankKicker}</p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            {bankHeading}
          </h1>
          <p className="leading-relaxed text-[var(--enem-muted)]">
            3.100+ questões oficiais com referência e link para prova e gabarito do Inep, além de
            140 questões inéditas estilo ENEM revisadas nas 14 matérias. A correção pelo gabarito
            pede conta gratuita.
          </p>
        </header>
        <div
          className="flex flex-wrap gap-x-4 gap-y-1 border-b border-[var(--enem-line)]"
          role="group"
          aria-label="Filtrar por área"
        >
          {["", ...AREAS].map((area) => (
            <button
              key={area || "todas"}
              type="button"
              className="enem-area-tab"
              aria-pressed={filters.area === area}
              onClick={() =>
                onViewChange({
                  ...view,
                  filters: { ...filters, area, subject: "" },
                  page: 1,
                })
              }
            >
              {area || "Todas"}
            </button>
          ))}
        </div>
        <Link
          to="/materiais"
          hash="provas-e-gabaritos"
          className="enem-link inline-flex min-h-11 items-center gap-2 text-sm font-bold"
        >
          <BookOpen size={16} aria-hidden /> Provas e gabaritos completos
        </Link>
        <SupplementalQuestions />
        <FilterBar
          filters={filters}
          setFilters={(next) =>
            onViewChange({
              ...view,
              filters: { ...next, commented: next.commented ?? false },
              page: 1,
            })
          }
          years={years}
          additionalOptions={
            <>
              <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={inAppPrompt}
                  onChange={(event) =>
                    onViewChange({ ...view, inAppPrompt: event.target.checked, page: 1 })
                  }
                  className="size-4"
                />
                Com enunciado no Focli
              </label>
              <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold">
                <input
                  ref={savedFilter}
                  type="checkbox"
                  checked={savedOnly}
                  onChange={(event) =>
                    onViewChange({ ...view, savedOnly: event.target.checked, page: 1 })
                  }
                  className="size-4"
                />
                Salvas
              </label>
            </>
          }
        >
          <label className="enem-filter">
            Dia
            <select
              value={day}
              onChange={(event) => onViewChange({ ...view, day: event.target.value, page: 1 })}
            >
              <option value="">Ambos os dias</option>
              <option value="1">1º dia</option>
              <option value="2">2º dia</option>
            </select>
          </label>
          <label className="enem-filter">
            Status
            <select
              value={status}
              onChange={(event) => onViewChange({ ...view, status: event.target.value, page: 1 })}
            >
              <option value="">Todas</option>
              <option value="new">Não respondidas</option>
              <option value="answered">Respondidas</option>
            </select>
          </label>
        </FilterBar>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold">
            {savedOnly ? "Questões salvas" : "Questões para praticar"}
          </h2>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {list.data?.total ?? 0} de {list.data?.catalogSize ?? 0} questões
          </p>
        </div>
        {savedOnly && (
          <p className="text-sm text-muted-foreground">
            Suas questões salvas ficam disponíveis neste navegador.
          </p>
        )}
        {(list.data?.total ?? 0) === 0 && (
          <div className="enem-card space-y-3 p-5 text-sm">
            <p>
              {savedOnly && savedQuestions.size === 0
                ? "Você ainda não salvou nenhuma questão."
                : "Nenhuma questão corresponde aos filtros. Tente escolher a área em vez da matéria."}
            </p>
            {savedOnly && (
              <button
                type="button"
                className="enem-button enem-button-secondary"
                onClick={() => {
                  savedFilter.current?.focus();
                  onViewChange({ ...view, savedOnly: false, page: 1 });
                }}
              >
                Mostrar também as demais questões
              </button>
            )}
          </div>
        )}
        <ul className="space-y-3">
          {visibleResults.map((question) => {
            const attempt = latest.get(question.id);
            return (
              <li key={question.id} className="enem-question-card space-y-3 p-4 sm:p-5">
                <p className="text-xs leading-relaxed text-[var(--enem-muted)]">
                  {origin(question)} · {question.area}
                </p>
                <h3 className="text-lg font-bold">{question.title}</h3>
                {question.prompt && (
                  <p className="line-clamp-3 text-sm leading-relaxed text-[var(--enem-ink)]">
                    {question.prompt}
                  </p>
                )}
                {question.topic && <p className="text-sm font-semibold">{question.topic}</p>}
                {isStyleQuestion(question) ? (
                  <p className="text-xs font-medium text-[var(--enem-muted)]">
                    Questão inédita estilo ENEM · Material autoral (fora das provas oficiais do
                    Inep)
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                    <a
                      className="enem-source"
                      href={question.exam}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Prova oficial Inep
                    </a>
                    <a className="enem-source" href={question.key} target="_blank" rel="noreferrer">
                      Gabarito oficial
                    </a>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Chip>{question.subject ?? question.area}</Chip>
                  {!question.prompt && <Chip>Enunciado no PDF</Chip>}
                  {hasReviewedExplanation(question) && <Chip>Comentada</Chip>}
                  <Chip>{attempt ? "Respondida" : "Não respondida"}</Chip>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <Link
                    to="/questoes"
                    search={{ questao: question.id }}
                    state={{ focliEnemBank: { ...view, page: currentPage } }}
                    className="enem-button"
                    aria-label={`Resolver: ${question.title}`}
                  >
                    Resolver <ArrowRight size={16} aria-hidden />
                  </Link>
                  <SaveQuestionButton
                    owner={owner}
                    question={question}
                    saved={savedQuestions.has(question.id)}
                    onRemove={() => {
                      if (savedOnly) savedFilter.current?.focus();
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        {pages > 1 && (
          <nav
            className="flex flex-wrap items-center justify-between gap-3"
            aria-label="Páginas de questões"
          >
            <button
              type="button"
              className="enem-button enem-button-secondary"
              disabled={currentPage === 1}
              onClick={() => onViewChange({ ...view, page: currentPage - 1 })}
            >
              ← Anterior
            </button>
            <span className="text-sm text-muted-foreground" aria-live="polite">
              Página {currentPage} de {pages}
            </span>
            <button
              type="button"
              className="enem-button enem-button-secondary"
              disabled={currentPage === pages}
              onClick={() => onViewChange({ ...view, page: currentPage + 1 })}
            >
              Próxima →
            </button>
          </nav>
        )}
        <p className="text-xs text-muted-foreground">
          PPL e 2ª aplicação podem compartilhar itens. O enunciado original está na prova do Inep.
        </p>
      </div>
      <aside className="min-w-0 space-y-4">
        <AreaProgressRail />
        <PlusStudyCard />
        <section className="enem-card space-y-3 p-5" aria-labelledby="bank-year-filter-title">
          <h2 id="bank-year-filter-title" className="text-sm font-semibold">
            Filtrar por edição do ENEM
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="enem-filter-pill"
              aria-pressed={filters.year === ""}
              onClick={() => onViewChange({ ...view, filters: { ...filters, year: "" }, page: 1 })}
            >
              Todas
            </button>
            {years.map((year) => (
              <button
                key={year}
                type="button"
                className="enem-filter-pill"
                aria-pressed={filters.year === String(year)}
                onClick={() =>
                  onViewChange({
                    ...view,
                    filters: { ...filters, year: String(year) },
                    page: 1,
                  })
                }
              >
                {year}
              </button>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}

function NotebookLocked() {
  const { source } = usePractice();
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    trackEvent("free_limit_reached", {
      user_type: source === "account" ? "authenticated" : "guest",
      trigger: "caderno_erros",
    });
  }, [source]);

  return (
    <div className="space-y-5">
      <p className="enem-kicker-plus">EXCLUSIVO FOCLI PLUS</p>
      <section
        className="enem-card-highlight space-y-4 p-4 sm:p-5"
        aria-labelledby="caderno-plus-lock-title"
      >
        <h2
          id="caderno-plus-lock-title"
          className="text-sm font-semibold text-[var(--enem-highlight-border)]"
        >
          Recurso exclusivo do Focli Plus
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <article className="enem-card space-y-2 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Check size={16} className="shrink-0 text-[var(--enem-progress)]" aria-hidden />
              Retentativa de erros
            </p>
            <p className="text-sm leading-relaxed text-[var(--enem-muted)]">
              Refaça as questões do ENEM que você errou nos treinos.
            </p>
          </article>
          <article className="enem-card space-y-2 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <BookOpen size={16} className="shrink-0" aria-hidden />
              Comentários disponíveis
            </p>
            <p className="text-sm leading-relaxed text-[var(--enem-muted)]">
              Consulte as explicações disponíveis, passo a passo, para cada item.
            </p>
          </article>
          <article className="enem-card space-y-2 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Lock size={16} className="shrink-0" aria-hidden />
              Referência oficial do Inep
            </p>
            <p className="text-sm leading-relaxed text-[var(--enem-muted)]">
              Identifique a matriz de competências e habilidades cobradas.
            </p>
          </article>
        </div>
      </section>
      <section className="enem-card space-y-4 p-5">
        <p className="flex items-start gap-2 text-sm font-semibold">
          <Lock size={16} className="mt-0.5 shrink-0" aria-hidden />
          Ver comentários e refazer é exclusivo do Focli Plus.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/premium" search={{ origem: "caderno_erros" }} className="enem-button">
            Conhecer o Focli Plus
          </Link>
          <Link to="/questoes" className="enem-button enem-button-secondary">
            Praticar questões grátis
          </Link>
        </div>
        <p className="text-xs leading-relaxed text-[var(--enem-muted)]">
          O progresso por área continua no plano grátis. A correção pelo gabarito pede conta
          gratuita.
        </p>
      </section>
    </div>
  );
}

export function Notebook({ reviewFilters }: { reviewFilters?: Filters | undefined } = {}) {
  const { attempts, hasPlus, ready, error, source, solution } = usePractice();
  const [filters, setFilters] = useState(reviewFilters ?? EMPTY_FILTERS);
  const [status, setStatus] = useState(reviewFilters ? "pending" : "");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [solutions, setSolutions] = useState<
    Record<
      string,
      | { status: "loading" }
      | { status: "ready"; correction: PracticeSolution }
      | { status: "error" }
    >
  >({});
  const loadSolution = async (questionId: string) => {
    setSolutions((previous) => ({ ...previous, [questionId]: { status: "loading" } }));
    try {
      const correction = await solution(questionId);
      setSolutions((previous) => ({ ...previous, [questionId]: { status: "ready", correction } }));
    } catch {
      setSolutions((previous) => ({ ...previous, [questionId]: { status: "error" } }));
    }
  };
  const catalogYears = useEnemCatalogYears();
  const errorIds = summarizeErrors(attempts).map((entry) => entry.questionId);
  const loadedErrors = useEnemQuestionsByIds(errorIds);
  const byId = new Map((loadedErrors.data?.items ?? []).map((question) => [question.id, question]));
  const errors = summarizeErrors(attempts).filter((entry) => byId.has(entry.questionId));
  const corrected = errors.filter((entry) => entry.lastAttempt.correct).length;
  const candidates = errors.flatMap((entry) => {
    const question = byId.get(entry.questionId);
    return question ? [question] : [];
  });
  const matched = new Set(filterQuestionList(filters, candidates).map((question) => question.id));
  const rows = errors.filter(
    (entry) =>
      matched.has(entry.questionId) &&
      (!status || entry.lastAttempt.correct === (status === "corrected")),
  );
  const firstPending =
    ready && !error && hasPlus ? nextPendingReview(rows, filters, candidates) : undefined;
  const study = firstPending ? studyFromPendingErrors(rows, candidates) : undefined;

  return (
    <div className="enem-study-grid">
      <div className="min-w-0 space-y-5">
        <header className="max-w-3xl space-y-2.5">
          <p className="enem-kicker">Início / Caderno de Erros</p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            Caderno de Erros no Focli Plus
          </h1>
          <p className="leading-relaxed text-[var(--enem-muted)]">
            Refaça questões do ENEM que você errou e acesse comentários disponíveis, com referência
            oficial do Inep.
          </p>
        </header>
        {!ready || error || (errorIds.length > 0 && loadedErrors.isPending) ? (
          <PracticeFeedback />
        ) : !hasPlus ? (
          <NotebookLocked />
        ) : (
          <>
            <p className="enem-kicker-plus">Exclusivo Focli Plus</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { title: "Erros no histórico", value: errors.length },
                { title: "Para revisar", value: errors.length - corrected },
                { title: "Acertadas ao refazer", value: corrected },
              ].map((item) => (
                <div className="enem-card p-5" key={item.title}>
                  <p className="font-display text-[26px] font-semibold">{item.value}</p>
                  <p className="text-sm text-muted-foreground">{item.title}</p>
                </div>
              ))}
            </div>
            {study && (
              <aside
                aria-label="Sugestão de estudo"
                className="enem-card flex flex-wrap items-start gap-3 p-4 sm:items-center sm:p-5"
              >
                <BookOpen size={21} className="mt-1 shrink-0" aria-hidden />
                <div className="min-w-[10rem] flex-1">
                  <p className="enem-kicker">Sua próxima revisão</p>
                  <h2 className="mt-1 text-lg font-extrabold">
                    Revise {study.subject ?? study.area}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Você tem {study.count} questões dessa {study.subject ? "matéria" : "área"} para
                    revisar nesta seleção.
                  </p>
                </div>
                <Link
                  to="/materiais"
                  search={{ area: study.area, materia: study.subject }}
                  className="enem-button enem-button-secondary"
                >
                  Abrir materiais <ArrowRight size={15} aria-hidden />
                </Link>
              </aside>
            )}
            <FilterBar filters={filters} setFilters={setFilters} years={catalogYears.data ?? []}>
              <label className="enem-filter">
                Revisão
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option value="">Todas</option>
                  <option value="pending">Para revisar</option>
                  <option value="corrected">Acertadas ao refazer</option>
                </select>
              </label>
            </FilterBar>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-[22px] font-semibold">Seu histórico de erros</h2>
              {firstPending && (
                <Link
                  to="/questoes"
                  search={{ questao: firstPending.id, sessao: "revisao" }}
                  state={{ focliEnemReview: filters }}
                  className="enem-button"
                >
                  Revisar pendências →
                </Link>
              )}
            </div>
            {rows.length === 0 && (
              <div className="enem-card space-y-3 p-5">
                <p>
                  {errors.length === 0
                    ? "Nenhuma questão errada por enquanto. Suas próximas tentativas aparecem aqui."
                    : "Nenhum erro corresponde aos filtros."}
                </p>
                {errors.length === 0 && (
                  <Link to="/questoes" className="enem-button">
                    Praticar questões
                  </Link>
                )}
              </div>
            )}
            <ul className="space-y-3">
              {rows.map((entry) => {
                const question = byId.get(entry.questionId);
                if (!question) return null;
                const open = expanded === question.id;
                const loaded = solutions[question.id];
                return (
                  <li className="enem-card space-y-3 p-4" key={question.id}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold">{question.title}</h3>
                        <p className="text-xs text-muted-foreground">
                          {origin(question)} · {entry.wrongCount}{" "}
                          {entry.wrongCount === 1 ? "erro" : "erros"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip>
                          {entry.lastAttempt.correct && <Check size={14} aria-hidden />}
                          {entry.lastAttempt.correct ? "Acertada ao refazer" : "Para revisar"}
                        </Chip>
                        <button
                          type="button"
                          className="enem-button enem-button-secondary"
                          aria-expanded={open}
                          onClick={() => {
                            setExpanded(open ? null : question.id);
                            if (
                              !open &&
                              source === "account" &&
                              solutions[question.id]?.status !== "ready"
                            ) {
                              void loadSolution(question.id);
                            }
                          }}
                        >
                          {open
                            ? "Fechar"
                            : hasReviewedExplanation(question)
                              ? "Ver explicação"
                              : "Ver gabarito"}
                        </button>
                        <Link
                          to="/questoes"
                          search={{ questao: question.id, sessao: "revisao" }}
                          className="enem-button"
                        >
                          Refazer
                        </Link>
                      </div>
                    </div>
                    {open && (
                      <div className="space-y-2">
                        {source === "browser" ? (
                          <Solution
                            question={question}
                            selected={entry.firstError.selected}
                            correction={(() => {
                              const storedAnswer =
                                entry.lastAttempt.correctAnswer ?? entry.firstError.correctAnswer;
                              return storedAnswer === undefined
                                ? undefined
                                : { answerIndex: storedAnswer, explanation: null };
                            })()}
                          />
                        ) : loaded?.status === "ready" ? (
                          <Solution
                            question={question}
                            selected={entry.firstError.selected}
                            correction={loaded.correction}
                          />
                        ) : loaded?.status === "error" ? (
                          <div className="space-y-3">
                            <p role="alert">
                              Não foi possível carregar a explicação. Tente novamente.
                            </p>
                            <button
                              type="button"
                              className="enem-button enem-button-secondary"
                              onClick={() => void loadSolution(question.id)}
                            >
                              Tentar carregar explicação novamente
                            </button>
                          </div>
                        ) : (
                          <p role="status">Carregando explicação…</p>
                        )}
                        <Link
                          to="/materiais"
                          search={{ area: question.area, materia: question.subject }}
                          className="enem-link inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold"
                        >
                          {question.subject ? "Estudar esta matéria" : "Estudar esta área"}
                          <ArrowRight size={15} aria-hidden />
                        </Link>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
      <aside className="min-w-0 space-y-4">
        <AreaProgressRail />
        <PlusStudyCard notebookLink={false} />
      </aside>
    </div>
  );
}
