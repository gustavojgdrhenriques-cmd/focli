import { missionForDay } from "@/lib/enem/mission";
import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { origin, type Question } from "@/lib/enem/catalog";
import { PendingAttemptConflict, practiceDay } from "@/lib/enem/contracts";
import { PracticeFeedback, usePractice, type PracticeCorrection } from "./PracticeContext";
import { Chip, EnemHeading, PlusGate, Solution, SourceLinks } from "./ui";

const FREE_LIMIT = 5;

export function Quiz({
  question,
  retry = false,
  onNext,
  position,
}: {
  question: Question;
  retry?: boolean;
  onNext?: () => void;
  position?: string;
}) {
  const { attempts, record, ready, hasPlus, source, error } = usePractice();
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
  const solution = correction
    ? { answerIndex: correction.answerIndex, explanation: correction.explanation }
    : source === "account" && !hasPlus
      ? { answerIndex, explanation: null }
      : undefined;
  const choicesLocked = pending || (source === "account" && requestAttempt !== null);

  if (!ready || error) return <PracticeFeedback />;

  if (retry && (!hasPlus || !previousError)) {
    return (
      <div className="space-y-5">
        <EnemHeading label="Caderno de Erros" title="Refazer questão" />
        {!hasPlus ? (
          <PlusGate />
        ) : (
          <p className="enem-card p-5">Esta questão não está no seu histórico de erros.</p>
        )}
        <Link to="/caderno-de-erros" className="enem-button enem-button-secondary">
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
          title="Missão de hoje concluída"
          description="Você já respondeu ao limite diário de questões do plano gratuito."
        />
        <Link to="/planos-enem" className="enem-button">
          Conhecer o Plus
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Chip>
          {position ?? (retry ? "NOVA TENTATIVA · PLUS" : "PRÁTICA COM QUESTÕES OFICIAIS")}
        </Chip>
        <Link
          to={retry ? "/caderno-de-erros" : "/questoes"}
          className="enem-button enem-button-secondary"
        >
          {retry ? "Voltar ao caderno" : "Voltar ao banco"}
        </Link>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2.2fr)_minmax(16rem,1fr)]">
        <form
          className="enem-card space-y-4 p-5 sm:p-7"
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
              <p className="text-xs text-[#625b72]">
                Enunciado resumido · Consulte a prova para ler o original.
              </p>
              <p className="leading-relaxed">{question.prompt}</p>
              {question.note && (
                <p className="rounded-xl bg-[#f0edf4] p-3 text-sm">{question.note}</p>
              )}
            </>
          ) : (
            <div className="space-y-2.5 rounded-xl bg-[#f0edf4] p-4">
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
              const style =
                result !== null && index === answerIndex
                  ? "border-[#99dcb9] bg-[#ddf6ea]"
                  : result !== null && chosen
                    ? "border-[#efbeb2] bg-[#ffe9e3]"
                    : chosen
                      ? "border-[#5222aa] bg-[#ede4ff]"
                      : "border-[#e4e0eb] bg-white";
              return (
                <label
                  key={option}
                  className={`flex min-h-12 flex-wrap items-center gap-3 rounded-xl border px-3 py-2 text-sm ${style}`}
                >
                  <input
                    type="radio"
                    name={name}
                    checked={chosen}
                    onChange={() => setSelected(index)}
                    className="accent-[#5222aa]"
                  />
                  <span className="rounded-md bg-[#f0edf4] px-2 py-1 font-bold">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="min-w-0 flex-1">{option}</span>
                  {result !== null && index === answerIndex && <Chip tone="mint">Gabarito</Chip>}
                  {result !== null && chosen && index !== answerIndex && (
                    <Chip tone="rose">Sua resposta</Chip>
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
                  ? "Você acertou!"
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
                <Link to="/caderno-de-erros" className="enem-button">
                  Voltar ao caderno →
                </Link>
              )}
            </div>
          )}
          {saveFailed && (
            <p role="alert" className="text-sm text-[#9c3224]">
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
            <p className="text-sm text-[#625b72]">
              {question.subject && question.subject !== question.area
                ? question.area + " · " + question.subject
                : question.area}
            </p>
            {question.prompt && <SourceLinks question={question} includeKey={false} />}
          </aside>
        )}
      </div>
    </div>
  );
}

export function Mission() {
  const { attempts, source, hasPlus } = usePractice();
  const mission = missionForDay(attempts, source, hasPlus);
  const [index, setIndex] = useState(0);
  const current = mission[index];
  if (!current) {
    const today = attempts.filter(
      (attempt) => practiceDay(new Date(attempt.at), source) === practiceDay(new Date(), source),
    );
    const latest = new Map(today.map((attempt) => [attempt.questionId, attempt]));
    const recorded = [...latest.values()].filter((attempt) =>
      mission.some((question) => question.id === attempt.questionId),
    );
    const correct = recorded.filter((attempt) => attempt.correct).length;
    return (
      <div className="space-y-5">
        <EnemHeading label="Resumo da missão" title="Mais um passo no seu ENEM." />
        <div className="enem-card space-y-3 p-6">
          <p>
            <strong>{recorded.length}</strong> questões respondidas hoje ·{" "}
            <strong>{correct}</strong> acertos
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/caderno-de-erros" className="enem-button">
              Abrir Caderno de Erros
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
    <Quiz
      key={current.id}
      question={current}
      position={`Questão ${index + 1} de ${mission.length}`}
      onNext={() => setIndex(index + 1)}
    />
  );
}
