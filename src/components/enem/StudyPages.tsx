import { dailyMissionProgress } from "@/lib/enem/mission";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { practiceStreak, summarizeErrors } from "@/lib/enem/attempts";
import type { BankView } from "@/lib/enem/bank-view";
import {
  AREAS,
  QUESTIONS,
  QUESTIONS_BY_ID,
  filterQuestions,
  origin,
  type Filters,
} from "@/lib/enem/catalog";
import { practiceDay } from "@/lib/enem/contracts";
import { nextPendingReview } from "@/lib/enem/review";
import { useVolta } from "@/lib/volta-store";
import { PracticeFeedback, usePractice, type PracticeSolution } from "./PracticeContext";
import { Chip, EnemHeading, EnemIcon, FilterBar, PlusGate, Solution } from "./ui";

const EMPTY_FILTERS: Filters = { query: "", area: "", subject: "", year: "", application: "" };
const YEARS = [...new Set(QUESTIONS.map((question) => question.year))].sort((a, b) => b - a);
const AREA_ICONS = ["math", "languages", "nature", "humanities"];
const AREA_DETAILS = [
  "Porcentagem e funções",
  "Interpretação e idiomas",
  "Biologia, Física e Química",
  "História, sociedade e geografia",
];
const AREA_TONES = ["purple", "orange", "mint", "rose"] as const;
const BANK_PAGE_SIZE = 20;

export function Today() {
  const { attempts, source, ready, error, hasPlus } = usePractice();
  const progress = dailyMissionProgress(attempts, source, hasPlus);
  const { mission } = progress;
  const exhausted = mission.length === 0;
  const missionAction = exhausted
    ? "Explorar banco"
    : progress.finished
      ? "Ver resumo da missão"
      : progress.limitReached
        ? "Ver prática de hoje"
        : progress.completed > 0
          ? "Continuar missão →"
          : "Começar missão →";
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
      practiced: active.has(practiceDay(date, "browser")),
    };
  });
  const weekCount = week.filter((day) => day.practiced).length;

  if (!ready || error) return <PracticeFeedback />;

  return (
    <div className="space-y-[22px]">
      <div className="flex items-center justify-between gap-3">
        <p className="enem-kicker">Seu estudo / Hoje</p>
        <Chip tone="orange">
          ⚡ {streak} {streak === 1 ? "dia seguido" : "dias seguidos"}
        </Chip>
      </div>
      <EnemHeading
        label="Missão diária"
        title={firstName ? `Oi, ${firstName}! Bora praticar?` : "Bora praticar?"}
        description={
          exhausted
            ? "Você já respondeu às questões disponíveis. O banco continua em expansão."
            : progress.finished
              ? "Você concluiu a missão de hoje. Confira seu resumo."
              : progress.limitReached
                ? "Você atingiu o limite gratuito de respostas de hoje."
                : progress.completed > 0
                  ? "Continue de onde parou, com suas respostas já salvas."
                  : "A missão de hoje já está pronta."
        }
      />
      <div className="grid items-center gap-[18px] xl:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        <section className="enem-hero flex items-center gap-5 rounded-[22px] p-6 sm:p-[26px]">
          <div className="min-w-0 flex-1 space-y-2.5">
            <p className="enem-kicker !text-[#d5ff78]">Missão / Questões oficiais</p>
            <h2 className="font-display text-[28px] font-extrabold leading-tight sm:text-[32px]">
              {exhausted
                ? "Você explorou o banco disponível"
                : progress.finished
                  ? "Missão de hoje concluída!"
                  : progress.limitReached
                    ? "Você já praticou hoje"
                    : "Do cálculo à interpretação"}
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-[#e2d3f5]">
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
                <p className="text-sm text-[#e2d3f5]">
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
              className="enem-button enem-button-lime"
            >
              {missionAction}
            </Link>
          </div>
          <img
            src="/enem/study-orbit.svg"
            width="156"
            height="156"
            alt=""
            className="hidden shrink-0 sm:block"
          />
        </section>
        <section className="enem-card space-y-2.5 p-5">
          <p className="enem-kicker">Sua semana</p>
          <h2 className="font-display text-[25px] font-extrabold">
            {streak} {streak === 1 ? "dia seguido" : "dias seguidos"}
          </h2>
          <p className="text-sm text-[#625b72]">Praticar um pouco já conta.</p>
          <ol aria-label="Dias de prática na semana" className="grid grid-cols-7 gap-1.5">
            {week.map((day) => (
              <li
                key={day.key}
                aria-label={day.key + (day.practiced ? " · praticou" : " · não praticou")}
                className={`grid h-[42px] place-items-center rounded-[11px] text-xs font-bold ${day.practiced ? "bg-[#ddf6ea] text-[#156244]" : "bg-[#f0edf4] text-[#625b72]"}`}
              >
                {day.label}
              </li>
            ))}
          </ol>
          <p className="text-xs text-[#625b72]">Meta da semana · {weekCount} de 5 dias</p>
          <progress
            className="h-2 w-full accent-[#5222aa]"
            value={Math.min(weekCount, 5)}
            max={5}
            aria-label="Meta semanal"
          />
        </section>
      </div>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-extrabold">Escolha o que praticar</h2>
          <Link to="/questoes" className="enem-button enem-button-secondary">
            Ver banco de questões
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {AREAS.map((area, index) => (
            <Link
              key={area}
              to="/questoes"
              search={{ area }}
              className="enem-card flex flex-col items-start gap-2 p-4 hover:border-[#5222aa]"
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                <EnemIcon name={AREA_ICONS[index] ?? "math"} size={17} /> {area}
              </span>
              <span className="text-xs text-[#625b72]">{AREA_DETAILS[index]}</span>
              <Chip tone={AREA_TONES[index] ?? "purple"}>Praticar →</Chip>
            </Link>
          ))}
        </div>
      </section>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#effbdd] p-4">
        <div className="flex items-center gap-3">
          <EnemIcon name="notebook-callout" size={24} />
          <div>
            <h2 className="text-base font-bold">Seus erros têm um próximo passo.</h2>
            <p className="text-sm text-[#625b72]">
              Confira explicações e refaça as questões no Caderno de Erros Plus.
            </p>
          </div>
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
  const { attempts, ready, error } = usePractice();
  const { filters, day, status, inAppPrompt, page } = view;
  const latest = new Map(attempts.map((attempt) => [attempt.questionId, attempt]));
  const results = filterQuestions(filters).filter((question) => {
    const attempt = latest.get(question.id);
    return (
      (!inAppPrompt || Boolean(question.prompt)) &&
      (!day || String(question.day) === day) &&
      (!status || (status === "new" ? !attempt : Boolean(attempt)))
    );
  });

  if (!ready || error) return <PracticeFeedback />;

  const pages = Math.max(1, Math.ceil(results.length / BANK_PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visibleResults = results.slice(
    (currentPage - 1) * BANK_PAGE_SIZE,
    currentPage * BANK_PAGE_SIZE,
  );
  return (
    <div className="space-y-5">
      <EnemHeading
        label="Banco oficial / Inep"
        title="Banco de questões"
        description="Filtre as provas do ENEM por matéria, edição e aplicação."
      />
      <FilterBar
        filters={filters}
        setFilters={(next) =>
          onViewChange({
            ...view,
            filters: { ...next, commented: next.commented ?? false },
            page: 1,
          })
        }
        years={YEARS}
        additionalOptions={
          <label className="flex min-h-9 w-fit cursor-pointer items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={inAppPrompt}
              onChange={(event) =>
                onViewChange({ ...view, inAppPrompt: event.target.checked, page: 1 })
              }
              className="size-4 accent-[#5222aa]"
            />
            Com enunciado no Focli
          </label>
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
        <h2 className="font-display text-[22px] font-extrabold">Questões para praticar</h2>
        <p aria-live="polite" className="text-sm text-[#625b72]">
          {results.length} de {QUESTIONS.length} questões
        </p>
      </div>
      {results.length === 0 && (
        <p className="enem-card p-5 text-sm">
          Nenhuma questão corresponde aos filtros. Tente escolher a área em vez da matéria.
        </p>
      )}
      <ul className="space-y-3">
        {visibleResults.map((question) => {
          const attempt = latest.get(question.id);
          return (
            <li
              key={question.id}
              className="enem-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
            >
              <div>
                <h3 className="text-base font-bold">{question.title}</h3>
                <p className="text-xs text-[#625b72]">{origin(question)}</p>
                {question.topic && (
                  <p className="mt-1 text-xs font-semibold text-[#5222aa]">{question.topic}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip>{question.subject ?? question.area}</Chip>
                {!question.prompt && <Chip tone="gray">Enunciado no PDF</Chip>}
                {(question.hasExplanation ?? question.explanation.length > 0) && (
                  <Chip tone="mint">Comentada</Chip>
                )}
                <Chip tone="gray">{attempt ? "Respondida" : "Não respondida"}</Chip>
                <Link
                  to="/questoes"
                  search={{ questao: question.id }}
                  state={{ focliEnemBank: { ...view, page: currentPage } }}
                  className="enem-button"
                >
                  Resolver →
                </Link>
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
          <span className="text-sm text-[#625b72]" aria-live="polite">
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
      <p className="text-xs text-[#625b72]">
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
  const errors = summarizeErrors(attempts).filter((entry) => QUESTIONS_BY_ID.has(entry.questionId));
  const corrected = errors.filter((entry) => entry.lastAttempt.correct).length;
  const candidates = errors.flatMap((entry) => {
    const question = QUESTIONS_BY_ID.get(entry.questionId);
    return question ? [question] : [];
  });
  const matched = new Set(filterQuestions(filters, candidates).map((question) => question.id));
  const rows = errors.filter(
    (entry) =>
      matched.has(entry.questionId) &&
      (!status || entry.lastAttempt.correct === (status === "corrected")),
  );
  const firstPending = ready && !error && hasPlus ? nextPendingReview(rows, filters) : undefined;

  return (
    <div className="space-y-5">
      <EnemHeading
        label="Sua revisão / Focli Plus"
        title="Caderno de Erros"
        description="Todas as questões erradas em um lugar, com explicação e nova tentativa."
      />
      {!ready || error ? (
        <PracticeFeedback />
      ) : !hasPlus ? (
        <PlusGate />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { title: "Erros no histórico", value: errors.length, color: "bg-[#ede4ff]" },
              { title: "Para revisar", value: errors.length - corrected, color: "bg-[#ffe9e3]" },
              { title: "Acertadas ao refazer", value: corrected, color: "bg-[#ddf6ea]" },
            ].map((item) => (
              <div className={`rounded-2xl p-4 ${item.color}`} key={item.title}>
                <p className="font-display text-[26px] font-extrabold">{item.value}</p>
                <p className="text-sm text-[#625b72]">{item.title}</p>
              </div>
            ))}
          </div>
          <FilterBar filters={filters} setFilters={setFilters} years={YEARS}>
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
              const question = QUESTIONS_BY_ID.get(entry.questionId);
              if (!question) return null;
              const open = expanded === question.id;
              const loaded = solutions[question.id];
              return (
                <li className="enem-card space-y-3 p-4" key={question.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold">{question.title}</h3>
                      <p className="text-xs text-[#625b72]">
                        {origin(question)} · {entry.wrongCount}{" "}
                        {entry.wrongCount === 1 ? "erro" : "erros"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip tone={entry.lastAttempt.correct ? "mint" : "rose"}>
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
                          : (question.hasExplanation ?? question.explanation.length > 0)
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
                  {open &&
                    (source === "browser" ? (
                      <Solution question={question} selected={entry.firstError.selected} />
                    ) : loaded?.status === "ready" ? (
                      <Solution
                        question={question}
                        selected={entry.firstError.selected}
                        correction={loaded.correction}
                      />
                    ) : loaded?.status === "error" ? (
                      <div className="space-y-3">
                        <p role="alert">Não foi possível carregar a explicação. Tente novamente.</p>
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
                    ))}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
