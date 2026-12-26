import pages from "@/lib/enem/official-page-index.json";
import type { OptionReasons } from "@/lib/enem/option-feedback.server";
import { Link } from "@tanstack/react-router";
import { trackEvent } from "@/lib/analytics";
import { usePractice } from "./PracticeContext";
import { Check, NotebookPen, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useEnemQuestionsByIds } from "@/lib/enem/use-enem-catalog";
import {
  APPLICATIONS,
  AREAS,
  SUBJECTS,
  hasReviewedExplanation,
  isStyleQuestion,
  type Filters,
  type PublicQuestion,
} from "@/lib/enem/catalog";

export function EnemBrand() {
  return (
    <span className="inline-flex items-baseline gap-0.5 font-display text-[30px] font-extrabold leading-none tracking-[-0.075em]">
      focli
      <span className="size-[0.24em] rounded-full bg-current" aria-hidden />
    </span>
  );
}

export function EnemHeading({
  label,
  title,
  description,
}: {
  label: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="max-w-3xl space-y-2.5">
      <p className="enem-kicker">{label}</p>
      <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-[-0.045em] sm:text-[42px]">
        {title}
      </h1>
      {description && <p className="leading-relaxed text-muted-foreground">{description}</p>}
    </header>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="enem-chip inline-flex w-fit items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold">
      {children}
    </span>
  );
}

export function PlusStudyCard({ notebookLink = true }: { notebookLink?: boolean }) {
  return (
    <aside className="enem-card-highlight p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Caderno de Erros — Focli Plus</h2>
        <span
          className="mt-1 h-0.5 w-10 shrink-0 rounded-full bg-[var(--enem-highlight-border)]"
          aria-hidden
        />
      </div>
      <p className="mt-3 text-sm leading-relaxed">
        Caderno de Erros no Focli Plus • R$ 19,90/mês, R$ 49,90 trimestral ou R$ 149,90 anual (Pix,
        liberação imediata)
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--enem-muted)]">
        No Plus, salve as questões erradas e revise com os comentários disponíveis.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {notebookLink && (
          <Link
            to="/caderno-de-erros"
            className="enem-link inline-flex min-h-11 items-center text-sm font-semibold"
          >
            Abrir caderno
          </Link>
        )}
        <Link
          to="/premium"
          className="enem-link inline-flex min-h-11 items-center text-sm font-semibold"
        >
          Conhecer o Plus
        </Link>
      </div>
    </aside>
  );
}

export function AreaProgressRail() {
  const { attempts } = usePractice();
  const ids = [...new Set(attempts.map((attempt) => attempt.questionId))];
  const catalog = useEnemQuestionsByIds(ids);
  const areaById = new Map(
    (catalog.data?.items ?? []).map((question) => [question.id, question.area]),
  );
  return (
    <section className="enem-card space-y-3 p-5" aria-labelledby="enem-area-progress-title">
      <h2 id="enem-area-progress-title" className="text-sm font-semibold">
        Progresso por área · Grátis
      </h2>
      {AREAS.map((area) => {
        const entries = attempts.filter((attempt) => areaById.get(attempt.questionId) === area);
        const correct = entries.filter((attempt) => attempt.correct).length;
        const percent = entries.length ? Math.round((100 * correct) / entries.length) : 0;
        return (
          <div key={area} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <Link to="/questoes" search={{ area }} className="enem-source font-semibold">
                {area}
              </Link>
              <span className="tabular-nums text-[var(--enem-muted)]">
                {correct} / {entries.length} ({percent}%)
              </span>
            </div>
            <progress
              className="enem-mission-progress"
              value={percent}
              max={100}
              aria-label={`Progresso em ${area}`}
            />
          </div>
        );
      })}
      <p className="text-xs leading-relaxed text-[var(--enem-muted)]">
        Os acertos por área aparecem depois que você pratica. O plano gratuito inclui 5 questões
        grátis por dia.
      </p>
    </section>
  );
}

export function SourceLinks({
  question,
  includeKey = true,
}: {
  question: PublicQuestion;
  includeKey?: boolean;
}) {
  if (isStyleQuestion(question) || !question.exam) {
    return (
      <p className="text-xs font-medium text-[var(--enem-muted)]">
        Questão inédita estilo ENEM · Material autoral (fora das provas oficiais do Inep)
      </p>
    );
  }
  const verifiedPages = (pages.pages as Record<string, number[]>)[question.id];
  const firstPage = verifiedPages?.[0] ?? question.page;
  const source =
    (pages.sourceOverrides as Record<string, string>)[question.id] ?? question.exam.split("#")[0];
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
      <a
        className="enem-source"
        href={firstPage ? `${source}#page=${firstPage}` : question.exam}
        target="_blank"
        rel="noreferrer"
      >
        {firstPage ? `Abrir prova oficial · p. ${firstPage} ↗` : "Abrir prova oficial ↗"}
      </a>
      {verifiedPages?.slice(1).map((page) => (
        <a
          key={page}
          className="enem-source"
          href={`${source}#page=${page}`}
          target="_blank"
          rel="noreferrer"
        >
          Página {page} da prova ↗
        </a>
      ))}
      {includeKey && (
        <a className="enem-source" href={question.key} target="_blank" rel="noreferrer">
          Ver gabarito do Inep ↗
        </a>
      )}
    </div>
  );
}

const letter = (index: number) => String.fromCharCode(65 + index);

export function Solution({
  question,
  selected,
  correction,
}: {
  question: PublicQuestion | (PublicQuestion & { answer: number });
  selected: number;
  correction?:
    | {
        answerIndex: number;
        explanation: readonly string[] | null;
        optionExplanations?: OptionReasons;
      }
    | undefined;
}) {
  const { source } = usePractice();
  const embedded = "answer" in question ? question.answer : undefined;
  const answerIndex = correction?.answerIndex ?? embedded;
  if (answerIndex === undefined) {
    return (
      <section className="enem-card space-y-3 p-5 sm:p-6" aria-label="Gabarito da questão">
        <p className="text-sm">
          O gabarito desta tentativa fica disponível depois de uma nova correção.
        </p>
      </section>
    );
  }
  const explanation = correction
    ? correction.explanation
    : hasReviewedExplanation(question) && question.explanation.length === 0
      ? null
      : question.explanation;
  const reasons = correction?.optionExplanations;
  return (
    <section
      className="enem-card space-y-3 p-5 sm:p-6"
      aria-label={reasons || explanation?.length ? "Explicação da questão" : "Gabarito da questão"}
    >
      <Chip>
        {selected === answerIndex ? <Check size={14} aria-hidden /> : <X size={14} aria-hidden />}
        {selected === answerIndex ? "Resposta correta" : "Resposta incorreta"}
      </Chip>
      <h2 className="font-display text-xl font-extrabold">
        Gabarito {String.fromCharCode(65 + answerIndex)}
        {question.prompt && " · " + question.options[answerIndex]}
      </h2>
      {reasons && (
        <div className="space-y-4 text-sm leading-relaxed">
          {selected !== answerIndex && reasons[selected] && (
            <div>
              <h3 className="font-extrabold">Por que {letter(selected)} está incorreta</h3>
              <p>{reasons[selected]}</p>
            </div>
          )}
          <div>
            <h3 className="font-extrabold">Por que {letter(answerIndex)} está correta</h3>
            <p>{reasons[answerIndex]}</p>
          </div>
          <details className="rounded-lg border p-3">
            <summary className="cursor-pointer font-bold">Entenda as outras alternativas</summary>
            <ul className="mt-2 space-y-2">
              {reasons.map(
                (reason, index) =>
                  index !== answerIndex &&
                  index !== selected && (
                    <li key={index}>
                      <strong>{letter(index)}.</strong> {reason}
                    </li>
                  ),
              )}
            </ul>
          </details>
        </div>
      )}
      {explanation?.length ? (
        <ol className="list-decimal space-y-2 pl-5 leading-relaxed text-muted-foreground">
          {explanation.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      ) : reasons ? null : explanation === null && hasReviewedExplanation(question) ? (
        <>
          <p className="text-sm text-muted-foreground">A explicação desta questão está no Plus.</p>
          <Link
            to="/premium"
            search={{ origem: "explicacao" }}
            className="enem-button"
            onClick={() =>
              trackEvent("free_limit_reached", {
                user_type: source === "account" ? "authenticated" : "guest",
                trigger: "explicacao",
              })
            }
          >
            Ver a explicação agora
          </Link>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Correção pelo gabarito oficial. A resolução comentada desta questão ainda não está
          disponível.
        </p>
      )}
      <SourceLinks question={question} />
    </section>
  );
}

export function PlusGate() {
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
    <section className="enem-hero flex flex-wrap items-start gap-6 rounded-xl p-6 sm:p-8">
      <NotebookPen size={28} className="shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 space-y-4">
        <p className="enem-kicker">EXCLUSIVO FOCLI PLUS</p>
        <h2 className="font-display text-2xl font-extrabold sm:text-[31px]">
          Seu histórico, pronto para revisar.
        </h2>
        <p className="max-w-xl leading-relaxed text-[color:var(--enem-inverse-muted)]">
          Consulte os comentários disponíveis, refaça as questões e acompanhe cada tentativa.
        </p>
        <Link
          to="/premium"
          search={{ origem: "caderno_erros" }}
          className="enem-button enem-button-inverse"
        >
          Abrir o Caderno de Erros
        </Link>
      </div>
    </section>
  );
}

export function FilterBar({
  filters,
  setFilters,
  years,
  children,
  additionalOptions,
}: {
  filters: Filters;
  setFilters: (next: Filters) => void;
  years: readonly number[];
  children?: ReactNode;
  additionalOptions?: ReactNode;
}) {
  const subjects =
    filters.area && AREAS.some((area) => area === filters.area)
      ? SUBJECTS[filters.area as keyof typeof SUBJECTS]
      : Object.values(SUBJECTS).flat();

  return (
    <div className="enem-card space-y-4 p-4 sm:p-6">
      <label className="grid gap-1.5 text-sm font-bold text-muted-foreground">
        Buscar questão
        <input
          type="search"
          value={filters.query}
          onChange={(event) => setFilters({ ...filters, query: event.target.value })}
          className="enem-input w-full"
          placeholder="Assunto ou palavra-chave"
        />
      </label>
      <div className="grid grid-cols-2 gap-3 lg:flex lg:flex-wrap">
        <label className="enem-filter col-span-2 min-[420px]:col-span-1">
          Área
          <select
            value={filters.area}
            onChange={(event) => setFilters({ ...filters, area: event.target.value, subject: "" })}
          >
            <option value="">Todas as áreas</option>
            {AREAS.map((area) => (
              <option key={area}>{area}</option>
            ))}
          </select>
        </label>
        <label className="enem-filter col-span-2 min-[420px]:col-span-1">
          Matéria
          <select
            value={filters.subject}
            onChange={(event) => setFilters({ ...filters, subject: event.target.value })}
          >
            <option value="">Todas as matérias</option>
            {subjects.map((subject) => (
              <option key={subject}>{subject}</option>
            ))}
          </select>
        </label>
        <label className="enem-filter">
          Ano
          <select
            value={filters.year}
            onChange={(event) => setFilters({ ...filters, year: event.target.value })}
          >
            <option value="">Todos os anos</option>
            {years
              .filter((year) => year > 0)
              .map((year) => (
                <option key={year}>{year}</option>
              ))}
          </select>
        </label>
        {children}
      </div>
      <fieldset>
        <legend className="enem-kicker mb-1.5">Aplicação</legend>
        <div className="flex flex-wrap gap-2">
          {["", ...APPLICATIONS].map((application) => (
            <button
              key={application}
              type="button"
              aria-pressed={filters.application === application}
              onClick={() => setFilters({ ...filters, application })}
              className="enem-filter-pill"
            >
              {application || "Todas"}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-x-6 border-t pt-2">
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={filters.commented ?? false}
            onChange={(event) => setFilters({ ...filters, commented: event.target.checked })}
            className="size-4"
          />
          Com resolução comentada
        </label>
        {additionalOptions}
      </div>
    </div>
  );
}
