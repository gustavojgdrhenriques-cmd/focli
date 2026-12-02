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
import { ArrowRight, BookOpen, Check } from "lucide-react";
import { useRef, useState } from "react";
import { practiceStreak, summarizeErrors } from "@/lib/enem/attempts";
import type { BankView } from "@/lib/enem/bank-view";
import {
  AREAS,
  filterQuestionList,
  hasReviewedExplanation,
  origin,
  type Filters,
} from "@/lib/enem/catalog";
import { practiceDay } from "@/lib/enem/contracts";
import { nextPendingReview, studyFromPendingErrors } from "@/lib/enem/review";
import { useSavedQuestions } from "@/lib/enem/saved-questions";
import { useVolta } from "@/lib/volta-store";
import { PracticeFeedback, usePractice, type PracticeSolution } from "./PracticeContext";
import { SaveQuestionButton } from "./SaveQuestionButton";
import { Chip, EnemHeading, FilterBar, PlusGate, Solution } from "./ui";

const EMPTY_FILTERS: Filters = { query: "", area: "", subject: "", year: "", application: "" };
const AREA_SYMBOLS = ["÷", "Aa", "↗", "◎"];
const AREA_DETAILS = [
  "Porcentagem e funções",
  "Interpretação e idiomas",
  "Biologia, Física e Química",
  "História, sociedade e geografia",
];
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

  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <EnemHeading
          label="Missão diária"
          title={firstName ? `Oi, ${firstName}! Bora praticar?` : "Seu próximo acerto começa aqui."}
          description={
            exhausted
              ? "Você já respondeu às questões disponíveis. O banco continua em expansão."
              : progress.finished
                ? "Você concluiu a missão de hoje. Confira seu resumo."
                : progress.limitReached
                  ? "Você atingiu o limite gratuito de respostas de hoje."
                  : progress.completed > 0
                    ? "Continue de onde parou. Uma questão por vez."
                    : "A missão de hoje já está pronta."
          }
        />
        <Chip>
          {streak} {streak === 1 ? "dia seguido" : "dias seguidos"}
        </Chip>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(15rem,1fr)]">
        <section className="enem-hero rounded-xl p-6 sm:p-8">
          <div className="space-y-4">
            <p className="enem-kicker">Sua missão de hoje</p>
            <h2 className="font-display text-[28px] font-extrabold leading-tight sm:text-[32px]">
              {exhausted
                ? "Você explorou o banco disponível"
                : progress.finished
                  ? "Missão de hoje concluída!"
                  : progress.limitReached
                    ? "Você já praticou hoje"
                    : "Do cálculo à interpretação."}
            </h2>
            <p className="max-w-lg leading-relaxed text-[color:var(--enem-inverse-muted)]">
              {exhausted
                ? "Consulte as provas oficiais e acompanhe as próximas questões do catálogo."
                : progress.finished
                  ? "Mais uma missão no seu histórico. Seus erros também podem virar revisão."
                  : progress.limitReached
                    ? "As respostas no banco também contam no limite diário. Volte amanhã ou pratique mais com o Plus."
                    : "Resolva questões que já caíram nas quatro áreas objetivas do ENEM."}
            </p>
            <div className="flex flex-wrap gap-2">
              {!exhausted && <Chip>{mission.length} questões</Chip>}
              {!exhausted && !progress.finished && !progress.limitReached && (
                <Chip>≈ 10 minutos</Chip>
              )}
            </div>
            {!exhausted && (
              <div className="max-w-lg space-y-2 py-1">
                <p className="text-sm text-[color:var(--enem-inverse-muted)]">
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
            <Link
              to="/questoes"
              search={exhausted ? {} : { sessao: "missao" }}
              className="enem-button enem-button-inverse w-full sm:w-fit"
            >
              {missionAction} <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </section>
        <section className="enem-card space-y-4 p-6 sm:p-8">
          <p className="enem-kicker">Constância, sem pressa</p>
          <h2 className="font-display text-[26px] font-extrabold">Sua semana.</h2>
          <p className="text-sm text-muted-foreground">Cada dia de prática conta.</p>
          <ol aria-label="Dias de prática na semana" className="grid grid-cols-7 gap-1.5 py-2">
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
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-extrabold">Escolha o que praticar</h2>
          <Link
            to="/questoes"
            className="enem-link inline-flex min-h-11 items-center text-sm font-semibold"
          >
            Ver banco de questões
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {AREAS.map((area, index) => (
            <Link
              key={area}
              to="/questoes"
              search={{ area }}
              className="flex min-w-0 flex-col items-start gap-2 border-t border-border py-4 hover:border-foreground"
            >
              <span className="mb-1 font-serif text-2xl leading-none" aria-hidden>
                {AREA_SYMBOLS[index]}
              </span>
              <span className="font-bold">{area}</span>
              <span className="text-sm text-muted-foreground">{AREA_DETAILS[index]}</span>
              <span className="enem-link mt-auto pt-2 text-sm font-semibold" aria-hidden>
                Praticar →
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-6">
        <div className="space-y-2">
          <p className="enem-kicker">Focli Plus</p>
          <h2 className="text-lg font-bold">Um erro também pode ser um começo.</h2>
          <p className="text-sm text-muted-foreground">
            Confira os comentários disponíveis e refaça questões no Caderno de Erros.
          </p>
        </div>
        <Link to="/caderno-de-erros" className="enem-button enem-button-secondary">
          Abrir caderno
        </Link>
      </section>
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
  const years = list.data?.years ?? [];
  return (
    <div className="space-y-5">
      <EnemHeading
        label="Banco oficial / Inep"
        title="Banco de questões"
        description="Filtre as provas do ENEM por matéria, edição e aplicação."
      />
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
        <h2 className="font-display text-[22px] font-extrabold">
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
      <ul className="divide-y divide-border border-y border-border">
        {visibleResults.map((question) => {
          const attempt = latest.get(question.id);
          return (
            <li
              key={question.id}
              className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 py-5"
            >
              <div className="min-w-0 basis-full space-y-1.5 lg:basis-auto lg:flex-1">
                <h3 className="text-lg font-bold">{question.title}</h3>
                <p className="text-sm text-muted-foreground">{origin(question)}</p>
                {question.topic && <p className="text-sm font-semibold">{question.topic}</p>}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Chip>{question.subject ?? question.area}</Chip>
                  {!question.prompt && <Chip>Enunciado no PDF</Chip>}
                  {hasReviewedExplanation(question) && <Chip>Comentada</Chip>}
                  <Chip>{attempt ? "Respondida" : "Não respondida"}</Chip>
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <Link
                  to="/questoes"
                  search={{ questao: question.id }}
                  state={{ focliEnemBank: { ...view, page: currentPage } }}
                  className="enem-button enem-button-secondary"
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
    <div className="space-y-5">
      <EnemHeading
        label="Sua revisão / Focli Plus"
        title="Caderno de Erros"
        description="Reúna as questões que errou, consulte os comentários disponíveis e tente de novo."
      />
      {!ready || error || (errorIds.length > 0 && loadedErrors.isPending) ? (
        <PracticeFeedback />
      ) : !hasPlus ? (
        <PlusGate />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { title: "Erros no histórico", value: errors.length },
              { title: "Para revisar", value: errors.length - corrected },
              { title: "Acertadas ao refazer", value: corrected },
            ].map((item) => (
              <div className="enem-card p-5" key={item.title}>
                <p className="font-display text-[26px] font-extrabold">{item.value}</p>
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
            <h2 className="font-display text-[22px] font-extrabold">Seu histórico de erros</h2>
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
  );
}
