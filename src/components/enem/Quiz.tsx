import { dailyMissionProgress } from "@/lib/enem/mission";
import { Link } from "@tanstack/react-router";
import { Check, Flame, Trophy, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { summarizeErrors } from "@/lib/enem/attempts";
import type { BankView } from "@/lib/enem/bank-view";
import {
  QUESTIONS,
  QUESTIONS_BY_ID,
  origin,
  type Filters,
  type Question,
} from "@/lib/enem/catalog";
import { PendingAttemptConflict, practiceDay } from "@/lib/enem/contracts";
import { nextPendingReview } from "@/lib/enem/review";
import { useSavedQuestions } from "@/lib/enem/saved-questions";
import { PracticeFeedback, usePractice, type PracticeCorrection } from "./PracticeContext";
import { RelatedPractice } from "./RelatedPractice";
import { SaveQuestionButton } from "./SaveQuestionButton";
import { Chip, EnemHeading, PlusGate, Solution, SourceLinks } from "./ui";

const FREE_LIMIT = 5;

export function Quiz({
  question,
  retry = false,
  onNext,
  position,
  bankView,
  reviewFilters,
}: {
  question: Question;
  retry?: boolean;
  onNext?: () => void;
  position?: string;
  bankView?: BankView | undefined;
  reviewFilters?: Filters | undefined;
}) {
  const { owner, attempts, record, ready, hasPlus, source, error } = usePractice();
  const savedQuestions = useSavedQuestions(owner);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [correction, setCorrection] = useState<PracticeCorrection | null>(null);
  const [saveFailed, setSaveFailed] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());
  const [requestAttempt, setRequestAttempt] = useState<Parameters<typeof record>[0] | null>(null);
  const name = useId();
  const answeredToday = attempts.filter(
    (attempt) => practiceDay(new Date(attempt.at), source) === practiceDay(new Date(), source),
  );
  const existing = [...(source === "account" ? attempts : answeredToday)]
    .reverse()
    .find((attempt) => attempt.questionId === question.id);
  const previousError = attempts.some(
    (attempt) => attempt.questionId === question.id && !attempt.correct,
  );
  const result = submitted ?? (!hasPlus ? (existing?.selected ?? null) : null);
  const atLimit =
    !hasPlus &&
    (source === "account"
      ? answeredToday.length
      : new Set(answeredToday.map((attempt) => attempt.questionId)).size) >= FREE_LIMIT;

  const answerIndex = correction?.answerIndex ?? question.answer;
  const successMessage = onNext ? "Você acertou! +100 pontos." : "Você acertou!";
  const solution = correction
    ? correction
    : source === "account" && !hasPlus
      ? { answerIndex, explanation: null }
      : undefined;
  const choicesLocked = pending || (source === "account" && requestAttempt !== null);

  if (!ready || error) return <PracticeFeedback />;

  const saveQuestion = !retry && !onNext && (
    <SaveQuestionButton owner={owner} question={question} saved={savedQuestions.has(question.id)} />
  );
  const backToBank = (
    <Link
      to="/questoes"
      state={bankView ? { focliEnemBank: bankView } : {}}
      replace={bankView !== undefined}
      className="enem-button enem-button-secondary"
    >
      Voltar ao banco
    </Link>
  );
  const notebookReturn = {
    to: "/caderno-de-erros" as const,
    state: reviewFilters ? { focliEnemReview: reviewFilters } : {},
    replace: reviewFilters !== undefined,
  };

  if (retry && (!hasPlus || !previousError)) {
    return (
      <div className="space-y-5">
        <EnemHeading label="Caderno de Erros" title="Refazer questão" />
        {!hasPlus ? (
          <PlusGate />
        ) : (
          <p className="enem-card p-5">Esta questão não está no seu histórico de erros.</p>
        )}
        <Link {...notebookReturn} className="enem-button enem-button-secondary">
          Voltar ao caderno
        </Link>
      </div>
    );
  }

  if (atLimit && result === null && !pending && !requestAttempt) {
    return (
      <div className="space-y-5">
        <EnemHeading
          label="Sua prática"
          title="Limite de hoje atingido"
          description="Você já respondeu ao limite diário de questões do plano gratuito."
        />
        <Link to="/planos-enem" className="enem-button">
          Conhecer o Plus
        </Link>
        <Link to="/hoje" className="enem-button enem-button-secondary">
          Voltar para Jogar
        </Link>
        {bankView && backToBank}
        {saveQuestion}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Chip>
          {position ?? (retry ? "NOVA TENTATIVA · PLUS" : "PRÁTICA COM QUESTÕES OFICIAIS")}
        </Chip>
        {retry ? (
          <Link {...notebookReturn} className="enem-button enem-button-secondary">
            Voltar ao caderno
          </Link>
        ) : (
          <div className="flex flex-wrap items-start gap-2">
            {onNext ? (
              <Link to="/hoje" className="enem-button enem-button-secondary">
                Sair da rodada
              </Link>
            ) : (
              backToBank
            )}
            {saveQuestion}
          </div>
        )}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2.2fr)_minmax(16rem,1fr)]">
        <form
          className="enem-card min-w-0 space-y-5 p-5 sm:p-8"
          onSubmit={(event) => {
            event.preventDefault();
            if (selected === null || result !== null || pending || !ready) return;
            const attempt = requestAttempt ?? {
              questionId: question.id,
              selected,
              correct: selected === question.answer,
              at: new Date().toISOString(),
            };
            setSaveFailed(null);
            if (source === "account") {
              setRequestAttempt(attempt);
              setPending(true);
            }
            const failed = (cause?: unknown) => {
              if (cause instanceof PendingAttemptConflict) {
                setSelected(cause.selected);
                setRequestAttempt({
                  ...attempt,
                  selected: cause.selected,
                  correct: cause.selected === question.answer,
                });
              }
              setSaveFailed(
                source === "account"
                  ? cause instanceof Error
                    ? cause.message
                    : "Não foi possível confirmar o envio. Tente novamente para salvar a mesma resposta."
                  : "O navegador não conseguiu salvar esta tentativa. Tente novamente.",
              );
              setPending(false);
            };
            const confirmed = (saved: boolean | PracticeCorrection) => {
              if (!saved) return failed();
              if (typeof saved !== "boolean") setCorrection(saved);
              setSubmitted(attempt.selected);
              setPending(false);
            };
            try {
              const saved = record(attempt, requestId);
              if (typeof saved === "boolean") confirmed(saved);
              else void saved.then(confirmed, failed);
            } catch (cause) {
              failed(cause);
            }
          }}
        >
          <EnemHeading label={origin(question)} title={question.title} />
          {question.prompt ? (
            <>
              <p className="text-xs text-muted-foreground">
                Enunciado resumido · Consulte a prova para ler o original.
              </p>
              {question.passage && (
                <p
                  lang={
                    question.subject === "Inglês"
                      ? "en"
                      : question.subject === "Espanhol"
                        ? "es"
                        : undefined
                  }
                  className="max-w-[65ch] border-l-2 border-[var(--enem-line)] pl-4 leading-relaxed"
                >
                  {question.passage}
                </p>
              )}
              <p className="max-w-[65ch] leading-relaxed">{question.prompt}</p>
              {question.note && <p className="rounded-xl bg-muted p-3 text-sm">{question.note}</p>}
            </>
          ) : (
            <div className="space-y-2.5 rounded-xl bg-muted p-4">
              <p className="text-sm leading-relaxed">
                Leia a questão {question.number} na página {question.page} do caderno oficial.
                Depois, volte e marque a letra escolhida.
              </p>
              <SourceLinks question={question} includeKey={false} />
            </div>
          )}
          <fieldset className="space-y-2.5" disabled={result !== null || choicesLocked}>
            <legend className="sr-only">Escolha uma alternativa</legend>
            {question.options.map((option, index) => {
              const chosen = (result ?? selected) === index;
              const state =
                result !== null && index === answerIndex
                  ? "correct"
                  : result !== null && chosen
                    ? "incorrect"
                    : chosen
                      ? "selected"
                      : "default";
              return (
                <label
                  key={option}
                  data-state={state}
                  className="enem-option flex min-h-12 flex-wrap items-center gap-2.5 px-3 py-2.5 has-[input:enabled]:cursor-pointer"
                >
                  <input
                    type="radio"
                    name={name}
                    checked={chosen}
                    onChange={() => setSelected(index)}
                    className="size-4 shrink-0"
                  />
                  <span className="rounded-md bg-muted px-2 py-1 text-sm font-bold">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="min-w-0 flex-1">{option}</span>
                  {state === "correct" && (
                    <Chip>
                      <Check size={14} aria-hidden /> Gabarito
                    </Chip>
                  )}
                  {state === "incorrect" && (
                    <Chip>
                      <X size={14} aria-hidden /> Sua resposta
                    </Chip>
                  )}
                </label>
              );
            })}
          </fieldset>
          {result === null ? (
            <button type="submit" className="enem-button" disabled={selected === null || pending}>
              {pending
                ? "Salvando resposta…"
                : saveFailed
                  ? "Tentar salvar novamente"
                  : `Verificar ${retry ? "nova tentativa" : "resposta"} →`}
            </button>
          ) : (
            <div role="status" className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-bold">
                {result === answerIndex
                  ? successMessage
                  : (correction ? correction.explanation?.length : question.explanation.length)
                    ? "Veja como resolver na explicação."
                    : "Confira a alternativa do gabarito oficial."}
              </span>
              {onNext && (
                <button type="button" className="enem-button" onClick={onNext}>
                  Continuar →
                </button>
              )}
              {retry && (
                <>
                  {reviewFilters && submitted !== null && (
                    <ReviewNext questionId={question.id} filters={reviewFilters} />
                  )}
                  <Link
                    {...notebookReturn}
                    className={reviewFilters ? "enem-button enem-button-secondary" : "enem-button"}
                  >
                    Voltar ao caderno →
                  </Link>
                </>
              )}
            </div>
          )}
          {saveFailed && (
            <p
              role="alert"
              className="border-l-2 border-foreground bg-muted py-2 pl-3 text-sm font-medium"
            >
              {saveFailed}
            </p>
          )}
        </form>
        {result !== null ? (
          <Solution question={question} selected={result} correction={solution} />
        ) : (
          <aside className="enem-card space-y-3 p-5">
            <p className="enem-kicker">Questão oficial</p>
            <h2 className="font-display text-xl font-extrabold">Sobre esta questão</h2>
            <p className="text-sm text-muted-foreground">
              {question.subject && question.subject !== question.area
                ? question.area + " · " + question.subject
                : question.area}
            </p>
            {question.prompt && <SourceLinks question={question} includeKey={false} />}
          </aside>
        )}
      </div>
      {!onNext && <RelatedPractice question={question} bankView={bankView} />}
    </div>
  );
}

function ReviewNext({ questionId, filters }: { questionId: string; filters: Filters }) {
  const { attempts } = usePractice();
  const next = nextPendingReview(summarizeErrors(attempts), filters, questionId);
  if (!next) return <span className="text-sm font-bold">Você chegou ao fim desta revisão.</span>;

  return (
    <Link
      to="/questoes"
      search={{ questao: next.id, sessao: "revisao" }}
      state={{ focliEnemReview: filters }}
      replace
      className="enem-button"
    >
      Próximo erro →
    </Link>
  );
}

function readExtraRound(key: string, day: string) {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return;
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value[0] !== day) return;
    const ids: unknown[] = value.slice(1);
    if (ids.length === 0 || ids.length > 5 || new Set(ids).size !== ids.length) return;
    const questions: Question[] = [];
    for (const id of ids) {
      const question = typeof id === "string" ? QUESTIONS_BY_ID.get(id) : undefined;
      if (!question?.prompt) return;
      questions.push(question);
    }
    return questions;
  } catch {
    return;
  }
}

export function Mission() {
  const { owner, source, hasPlus, ready, error } = usePractice();
  if (!ready || error) return <PracticeFeedback />;

  const now = new Date();
  const day = practiceDay(now, source);
  const storageKey = `focli:enem:extra-round:v1:${encodeURIComponent(owner)}`;
  const key = `${storageKey}:${day}:${hasPlus}`;
  return <ActiveMission key={key} now={now} day={day} storageKey={storageKey} />;
}

function ActiveMission(props: { now: Date; day: string; storageKey: string }) {
  const { now, day, storageKey } = props;
  const { attempts, source, hasPlus } = usePractice();
  const [extraRound, setExtraRound] = useState(() => {
    if (!hasPlus) return undefined;
    return readExtraRound(storageKey, day);
  });
  const progress = dailyMissionProgress(attempts, source, hasPlus, now, extraRound);
  const seen = new Set(attempts.map((attempt) => attempt.questionId));
  const nextRound =
    hasPlus && progress.finished
      ? QUESTIONS.filter((question) => question.prompt && !seen.has(question.id)).slice(0, 5)
      : [];

  const ids = progress.mission.map((question) => question.id).join(",");
  return (
    <MissionSession
      key={`${progress.day}:${hasPlus}:${ids}`}
      progress={progress}
      extra={hasPlus && Boolean(extraRound)}
      startNextRound={
        nextRound.length > 0
          ? () => {
              setExtraRound(nextRound);
              try {
                const ids = nextRound.map((question) => question.id);
                window.sessionStorage.setItem(storageKey, JSON.stringify([day, ...ids]));
              } catch {
                // Keep the active round available when browser storage is blocked.
              }
              window.scrollTo(0, 0);
            }
          : undefined
      }
    />
  );
}

function MissionSession({
  progress,
  extra,
  startNextRound,
}: {
  progress: ReturnType<typeof dailyMissionProgress>;
  extra: boolean;
  startNextRound: (() => void) | undefined;
}) {
  const { mission, answered, completed, correct, combo, bestCombo } = progress;
  // Keep the current correction visible until the player advances.
  const [currentId, setCurrentId] = useState<string | null>(() =>
    progress.limitReached ? null : (progress.next?.id ?? null),
  );
  const { hasPlus } = usePractice();
  const header = useRef<HTMLElement>(null);
  const current = mission.find((question) => question.id === currentId);
  const reviewSession = hasPlus ? "revisao" : undefined;
  const misses = mission.filter((question) =>
    answered.some((attempt) => attempt.questionId === question.id && !attempt.correct),
  );

  return (
    <div className="space-y-5">
      <section
        ref={header}
        tabIndex={-1}
        aria-label="Placar da rodada"
        className="enem-hero rounded-xl p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="enem-kicker">{extra ? "Rodada extra" : "Desafio diário do ENEM"}</p>
            <p className="mt-1 text-xl font-bold">
              {`${completed} de ${mission.length} etapas concluídas`}
            </p>
          </div>
          <p className="flex flex-wrap items-center gap-3 text-sm font-bold" role="status">
            <span className="inline-flex items-center gap-2">
              <Trophy size={18} aria-hidden /> {correct * 100} pontos
            </span>
            <span className="inline-flex items-center gap-2">
              <Flame size={18} aria-hidden /> {combo} em sequência
            </span>
          </p>
        </div>
        {mission.length > 0 && (
          <div>
            <progress
              className="sr-only"
              value={completed}
              max={mission.length}
              aria-label="Progresso da missão diária"
            />
            <ol aria-label="Resultado por etapa" className="mt-4 flex gap-2">
              {mission.map((question, index) => {
                const attempt = answered.find((entry) => entry.questionId === question.id);
                const status = attempt ? (attempt.correct ? "Acerto" : "Revisar") : "Pendente";
                return (
                  <li
                    key={question.id}
                    aria-current={question.id === currentId ? "step" : undefined}
                    className="flex min-h-8 min-w-0 flex-1 items-center justify-center rounded-md border border-white/35 text-sm font-bold aria-[current=step]:border-white"
                  >
                    {attempt?.correct ? (
                      <Check size={16} aria-hidden />
                    ) : attempt ? (
                      <X size={16} aria-hidden />
                    ) : (
                      <span aria-hidden>{index + 1}</span>
                    )}
                    <span className="sr-only">{`Etapa ${index + 1} · ${status}`}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </section>

      {current ? (
        <Quiz
          key={current.id}
          question={current}
          position={`Etapa ${mission.indexOf(current) + 1} de ${mission.length}`}
          onNext={() => {
            setCurrentId(progress.limitReached ? null : (progress.next?.id ?? null));
            header.current?.focus();
          }}
        />
      ) : (
        <section className="enem-card space-y-5 p-5 sm:p-7">
          <EnemHeading
            label="Resultado"
            title={
              mission.length === 0
                ? "Você explorou o banco disponível"
                : progress.finished
                  ? "Rodada concluída!"
                  : "Limite de hoje atingido"
            }
            description={
              progress.limitReached && !progress.finished
                ? "As respostas no banco também contam no limite diário. Você pode retomar a prática amanhã."
                : ""
            }
          />
          {completed > 0 && (
            <p className="font-semibold">
              {correct} de {completed} acertos · Melhor sequência de {bestCombo}
            </p>
          )}
          {misses.length > 0 && (
            <div>
              <h2 className="font-bold">Revise as questões que errou</h2>
              <ul className="mt-2 divide-y divide-border">
                {misses.map((question) => (
                  <li key={question.id}>
                    <Link
                      to="/questoes"
                      search={{ questao: question.id, sessao: reviewSession }}
                      className="enem-link inline-flex min-h-11 items-center text-sm"
                    >
                      {question.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            {startNextRound && (
              <button type="button" className="enem-button" onClick={startNextRound}>
                Jogar próxima rodada →
              </button>
            )}
            <Link to="/hoje" className="enem-button enem-button-secondary">
              Voltar para Jogar
            </Link>
            <Link to="/questoes" className="enem-button enem-button-secondary">
              Explorar banco
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
