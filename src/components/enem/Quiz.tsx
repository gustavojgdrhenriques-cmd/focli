import { dailyMissionProgress } from "@/lib/enem/mission";
import { Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { summarizeErrors } from "@/lib/enem/attempts";
import type { BankView } from "@/lib/enem/bank-view";
import { origin, type Filters, type Question } from "@/lib/enem/catalog";
import { PendingAttemptConflict, practiceDay } from "@/lib/enem/contracts";
import { nextPendingReview } from "@/lib/enem/review";
import { useSavedQuestions } from "@/lib/enem/saved-questions";
import { PracticeFeedback, usePractice, type PracticeCorrection } from "./PracticeContext";
import { OriginalQuestion } from "./OriginalQuestion";
import { RelatedPractice } from "./RelatedPractice";
import { SaveQuestionButton } from "./SaveQuestionButton";
import { Chip, EnemHeading, PlusGate, Solution } from "./ui";

const FREE_LIMIT = 5;

export function Quiz({
  question,
  retry = false,
  onNext,
  position,
  bankView,
  reviewFilters,
  requestId: providedRequestId,
  initialSelected,
  onSubmitPrepared,
  onConfirmed,
  onHintUsed,
  onSubmitPendingChange,
  disabledReason,
  showHints = false,
  hint,
}: {
  question: Question;
  requestId?: string;
  initialSelected?: number | undefined;
  onSubmitPrepared?: (selected: number) => boolean | void;
  onConfirmed?: (result: {
    id: string;
    questionId: string;
    selected: number;
    answerIndex: number;
    correct: boolean;
    at: string;
  }) => void;
  onHintUsed?: () => void;
  onSubmitPendingChange?: (pending: boolean) => void;
  disabledReason?: string | undefined;
  showHints?: boolean;
  hint?: string | undefined;
  retry?: boolean;
  onNext?: () => void;
  position?: string;
  bankView?: BankView | undefined;
  reviewFilters?: Filters | undefined;
}) {
  const { owner, attempts, record, ready, hasPlus, source, error } = usePractice();
  const savedQuestions = useSavedQuestions(owner);
  const [selected, setSelected] = useState<number | null>(initialSelected ?? null);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [correction, setCorrection] = useState<PracticeCorrection | null>(null);
  const [saveFailed, setSaveFailed] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [requestId] = useState(() => providedRequestId ?? crypto.randomUUID());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [hintOpen, setHintOpen] = useState(false);
  const [originalOptions, setOriginalOptions] = useState<Question["options"] | null>(null);
  const [requestAttempt, setRequestAttempt] = useState<Parameters<typeof record>[0] | null>(() =>
    initialSelected === undefined
      ? null
      : {
          questionId: question.id,
          selected: initialSelected,
          correct: initialSelected === question.answer,
          at: new Date().toISOString(),
        },
  );
  const name = useId();
  const today = practiceDay(new Date(), source);
  const answeredToday = attempts.filter(
    (attempt) => practiceDay(new Date(attempt.at), source) === today,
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
          Ver prática de hoje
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
            {backToBank}
            {saveQuestion}
          </div>
        )}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2.2fr)_minmax(16rem,1fr)]">
        <form
          className="enem-card min-w-0 space-y-5 p-5 sm:p-8"
          onSubmit={(event) => {
            event.preventDefault();
            if (selected === null || result !== null || pending || !ready || disabledReason) return;
            try {
              if (onSubmitPrepared?.(selected) === false) return;
            } catch {
              setSaveFailed(
                "Não foi possível preservar esta resposta no navegador. Tente novamente.",
              );
              return;
            }
            const attempt = requestAttempt ?? {
              questionId: question.id,
              selected,
              correct: selected === question.answer,
              at: new Date().toISOString(),
            };
            setSaveFailed(null);
            onSubmitPendingChange?.(true);
            if (source === "account") {
              setRequestAttempt(attempt);
              setPending(true);
            }
            const failed = (cause?: unknown) => {
              if (!mounted.current) return;
              onSubmitPendingChange?.(false);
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
              if (!mounted.current) return;
              if (!saved) return failed();
              if (typeof saved !== "boolean") setCorrection(saved);
              setSubmitted(attempt.selected);
              setPending(false);
              onSubmitPendingChange?.(false);
              const confirmedAnswer =
                typeof saved === "boolean" ? question.answer : saved.answerIndex;
              onConfirmed?.({
                id: typeof saved === "boolean" ? requestId : (saved.id ?? requestId),
                questionId: question.id,
                selected: attempt.selected,
                answerIndex: confirmedAnswer,
                correct: attempt.selected === confirmedAnswer,
                at: typeof saved === "boolean" ? attempt.at : (saved.at ?? attempt.at),
              });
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
          <OriginalQuestion question={question} onOptions={setOriginalOptions} />
          {question.prompt && (
            <details className="rounded-xl border p-4">
              <summary className="cursor-pointer text-sm font-bold">
                Resumo de estudo do Focli
              </summary>
              <p className="pt-3 text-xs text-muted-foreground">
                Adaptação editorial. A imagem acima contém o original.
              </p>
              {question.passage && (
                <p
                  className="pt-3 leading-relaxed"
                  lang={
                    question.subject === "Inglês"
                      ? "en"
                      : question.subject === "Espanhol"
                        ? "es"
                        : undefined
                  }
                >
                  {question.passage}
                </p>
              )}
              <p className="pt-3 leading-relaxed">{question.prompt}</p>
              {question.note && <p className="pt-3 text-sm">{question.note}</p>}
            </details>
          )}
          {showHints && result === null && (
            <div className="rounded-xl border p-4">
              <button
                type="button"
                className="enem-source text-sm"
                aria-expanded={hintOpen}
                onClick={() => {
                  if (!hintOpen) onHintUsed?.();
                  setHintOpen((value) => !value);
                }}
              >
                {hintOpen ? "Ocultar dica de estratégia" : "Ver dica de estratégia"}
              </button>
              {hintOpen && (
                <p className="pt-3 text-sm leading-relaxed">
                  {hint ??
                    "Leia o comando, identifique os dados relevantes e descarte apenas alternativas que contradizem o texto ou os cálculos."}
                </p>
              )}
            </div>
          )}
          {disabledReason && result === null && (
            <p role="status" className="rounded-xl border p-3 text-sm font-semibold">
              {disabledReason}
            </p>
          )}
          {!originalOptions && (
            <p className="text-xs text-muted-foreground">
              Marque a letra correspondente à alternativa na imagem. As versões resumidas aparecem
              apenas como apoio.
            </p>
          )}
          <fieldset
            className="space-y-2.5"
            disabled={result !== null || choicesLocked || Boolean(disabledReason)}
          >
            <legend className="sr-only">Escolha uma alternativa</legend>
            {(originalOptions ?? question.options).map((option, index) => {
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
                  key={index}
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
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{option}</span>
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
            <button
              type="submit"
              className="enem-button"
              disabled={selected === null || pending || Boolean(disabledReason)}
            >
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
                  ? "Você acertou!"
                  : (
                        correction
                          ? correction.optionExplanations?.length || correction.explanation?.length
                          : question.explanation.length
                      )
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
          <Solution
            question={question}
            selected={result}
            correction={solution}
            originalOptions={originalOptions}
            showSourceLinks={false}
          />
        ) : (
          <aside className="enem-card space-y-3 p-5">
            <p className="enem-kicker">Questão oficial</p>
            <h2 className="font-display text-xl font-extrabold">Sobre esta questão</h2>
            <p className="text-sm text-muted-foreground">
              {question.subject && question.subject !== question.area
                ? question.area + " · " + question.subject
                : question.area}
            </p>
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

export function Mission() {
  const { attempts, source, hasPlus, ready, error } = usePractice();
  if (!ready || error) return <PracticeFeedback />;
  const progress = dailyMissionProgress(attempts, source, hasPlus);
  return (
    <MissionSession
      key={`${progress.day}:${hasPlus}:${progress.mission.map((question) => question.id).join(",")}`}
      progress={progress}
      hasPlus={hasPlus}
    />
  );
}

function MissionSession({
  progress,
  hasPlus,
}: {
  progress: ReturnType<typeof dailyMissionProgress>;
  hasPlus: boolean;
}) {
  const { mission } = progress;
  // Keep the current correction visible until Continue, even after the history updates.
  const [currentId, setCurrentId] = useState<string | null>(() =>
    progress.limitReached ? null : (progress.next?.id ?? null),
  );
  const current = mission.find((question) => question.id === currentId);
  if (!current) {
    const exhausted = mission.length === 0;
    return (
      <div className="space-y-5">
        <EnemHeading
          label="Resumo da missão"
          title={
            exhausted
              ? "Você explorou o banco disponível"
              : progress.finished
                ? "Missão de hoje concluída"
                : progress.limitReached
                  ? "Limite de hoje atingido"
                  : "Sua missão de hoje"
          }
        />
        <div className="enem-card space-y-3 p-6">
          {exhausted ? (
            <p>
              Você já respondeu às questões disponíveis. O catálogo está em expansão; consulte as
              provas oficiais no banco.
            </p>
          ) : (
            <>
              <p>
                {progress.completed} de {mission.length} questões da missão respondidas hoje
              </p>
              <p className="font-display text-2xl font-extrabold">
                {progress.correct} {progress.correct === 1 ? "acerto" : "acertos"}
              </p>
              <progress
                className="enem-mission-progress"
                value={progress.completed}
                max={mission.length}
                aria-label="Progresso da missão diária"
              />
              {progress.completed > 0 && (
                <p className="text-sm text-muted-foreground">
                  O resumo considera a última resposta de hoje em cada questão da missão.
                </p>
              )}
              {progress.limitReached && !progress.finished && (
                <p className="text-sm text-muted-foreground">
                  Você atingiu o limite gratuito de hoje. Respostas fora da missão também contam.
                  Continue amanhã ou conheça o Plus para praticar mais.
                </p>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-3">
            <Link to="/caderno-de-erros" className="enem-button">
              {hasPlus ? "Revisar no Caderno de Erros" : "Conhecer o Caderno de Erros Plus"}
            </Link>
            <Link to="/questoes" className="enem-button enem-button-secondary">
              Explorar banco
            </Link>
            <Link to="/hoje" className="enem-button enem-button-secondary">
              Voltar para Hoje
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div className="enem-card space-y-2 px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {progress.completed} de {mission.length} questões respondidas na missão
        </p>
        <progress
          className="enem-mission-progress"
          value={progress.completed}
          max={mission.length}
          aria-label="Progresso da missão diária"
        />
      </div>
      <Quiz
        key={current.id}
        question={current}
        position={`Questão ${mission.indexOf(current) + 1} de ${mission.length}`}
        onNext={() => setCurrentId(progress.limitReached ? null : (progress.next?.id ?? null))}
      />
    </div>
  );
}
