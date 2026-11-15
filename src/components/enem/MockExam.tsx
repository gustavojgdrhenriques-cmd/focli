import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AREAS, QUESTIONS_BY_ID, SUBJECTS, type Area } from "@/lib/enem/catalog";
import { MOCK_DIFFICULTY } from "@/lib/enem/mock-difficulty";
import {
  DEFAULT_MOCK_CONFIG,
  FOREIGN_LANGUAGES,
  MOCK_DIFFICULTIES,
  MOCK_DIFFICULTY_LABELS,
  MOCK_HINTS,
  advanceMockExam,
  confirmMockAnswer,
  createMockExam,
  finishMockExam,
  markMockHint,
  mockEligibleQuestions,
  mockExpired,
  mockPoolForLevel,
  mockQuota,
  mockResults,
  prepareMockAnswer,
  readMockExam,
  resumeMockExam,
  writeMockExam,
  type MockAnswer,
  type MockConfig,
  type MockPractice,
  type MockSession,
} from "@/lib/enem/mock-exam";
import { PracticeFeedback, usePractice } from "./PracticeContext";
import { Quiz } from "./Quiz";
import { Chip, EnemHeading } from "./ui";

export function MockExam() {
  const { owner, ready, error, attempts, hasPlus, source } = usePractice();
  const practice = useMemo(() => ({ attempts, hasPlus, source }), [attempts, hasPlus, source]);
  const [loadedOwner, setLoadedOwner] = useState<string | null>(null);
  const [session, setSession] = useState<MockSession | null>(null);
  const current = useRef<MockSession | null>(null);
  const [building, setBuilding] = useState(false);
  const [pending, setPending] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [clock, setClock] = useState(() => Date.now());

  const commit = useCallback(
    (next: MockSession, requireStorage = false) => {
      try {
        writeMockExam(window.localStorage, owner, next);
        setStorageFailed(false);
      } catch {
        setStorageFailed(true);
        if (requireStorage) return false;
      }
      current.current = next;
      setSession(next);
      return true;
    },
    [owner],
  );

  useEffect(() => {
    if (!ready || error || loadedOwner === owner) return;
    let saved = null;
    try {
      saved = readMockExam(window.localStorage, owner);
    } catch {
      setStorageFailed(true);
    }
    if (saved) commit(resumeMockExam(saved, attempts, Date.now()));
    else {
      current.current = null;
      setSession(null);
    }
    setLoadedOwner(owner);
  }, [attempts, commit, error, loadedOwner, owner, ready]);

  const deadline = session?.deadline ?? null;
  const running = Boolean(session && !session.finishReason);
  useEffect(() => {
    if (!running || deadline === null) return;
    const update = () => setClock(Date.now());
    const interval = window.setInterval(update, 1000);
    const expiry = window.setTimeout(update, Math.max(0, deadline - Date.now()));
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(expiry);
      document.removeEventListener("visibilitychange", update);
    };
  }, [deadline, running]);

  const expired = Boolean(session && mockExpired(session, clock));
  useEffect(() => {
    const latest = current.current;
    if (expired && !pending && latest && !latest.finishReason && mockExpired(latest, Date.now()))
      commit(finishMockExam(latest, "tempo", Date.now()));
  }, [commit, expired, pending]);

  if (!ready || error) return <PracticeFeedback />;
  if (loadedOwner !== owner) return <p role="status">Carregando seu simulado…</p>;

  const storageMessage = storageFailed && (
    <p className="enem-card p-3 text-sm" role="status">
      O navegador não conseguiu guardar o simulado. Libere espaço de armazenamento para salvar
      respostas nesta sessão.
    </p>
  );

  if (!session || building) {
    return (
      <div className="space-y-5">
        {storageMessage}
        <MockBuilder
          practice={practice}
          initial={session?.config ?? DEFAULT_MOCK_CONFIG}
          onStart={(next) => {
            setClock(Date.now());
            setNotice("");
            setPending(false);
            setBuilding(false);
            commit(next);
          }}
          onCancel={session ? () => setBuilding(false) : undefined}
        />
      </div>
    );
  }
  if (session.finishReason) {
    return (
      <div className="space-y-5">
        {storageMessage}
        <MockSummary session={session} onNew={() => setBuilding(true)} />
      </div>
    );
  }

  const slot = session.slots[session.cursor]!;
  const question = QUESTIONS_BY_ID.get(slot.questionId);
  const quota = mockQuota(practice, new Date(clock));
  const outsideAnswer =
    !slot.answer &&
    !pending &&
    quota.alreadyAnswered.has(slot.questionId) &&
    !attempts.some((attempt) => "id" in attempt && attempt.id === slot.requestId);
  const unavailable = !question
    ? "Esta questão não está mais disponível no banco."
    : outsideAnswer
      ? "Você já respondeu a esta questão fora do simulado. No plano gratuito, siga para a próxima."
      : null;
  const seconds = deadline === null ? null : Math.max(0, Math.ceil((deadline - clock) / 1000));

  function latestForSlot() {
    const latest = current.current;
    if (
      !latest ||
      latest.id !== session?.id ||
      latest.cursor !== session.cursor ||
      latest.finishReason
    )
      return null;
    return latest;
  }

  function accept(answer: MockAnswer) {
    const latest = latestForSlot();
    if (!latest) return;
    const next = confirmMockAnswer(latest, answer);
    if (next !== latest) commit(next);
    else if (answer.id !== slot.requestId && answer.questionId === slot.questionId) {
      setNotice(
        "Uma tentativa anterior foi recuperada. Ela não entrou no resultado deste simulado.",
      );
      commit(advanceMockExam(latest, Date.now(), true));
    }
  }

  return (
    <div className="space-y-5">
      {storageMessage}
      {notice && (
        <p className="enem-card p-3 text-sm" role="status">
          {notice}
        </p>
      )}
      <section
        className="enem-card grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
        aria-label="Andamento do simulado"
      >
        <div className="min-w-0 space-y-1.5">
          <p className="enem-kicker">
            Seu simulado · {MOCK_DIFFICULTY_LABELS[session.config.difficulty]}
          </p>
          <p className="font-bold">
            Questão {session.cursor + 1} de {session.slots.length}
          </p>
          <progress
            className="enem-mission-progress"
            value={session.slots.filter(({ answer }) => answer !== null).length}
            max={session.slots.length}
            aria-label="Respostas confirmadas no simulado"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {seconds !== null && (
            <span
              className="font-mono text-sm font-bold tabular-nums"
              role="timer"
              aria-label="Tempo restante"
            >
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
          )}
          <button
            type="button"
            className="enem-button enem-button-secondary"
            disabled={pending || expired}
            onClick={() => {
              const latest = latestForSlot();
              if (latest) commit(finishMockExam(latest, "encerrado", Date.now()));
            }}
          >
            Encerrar simulado
          </button>
        </div>
      </section>
      {expired && (
        <p role="status" className="enem-card p-4 text-sm">
          Tempo esgotado. {pending && "Confirmando a resposta enviada."}
        </p>
      )}
      {unavailable ? (
        <div className="enem-card space-y-3 p-5">
          <p>{unavailable}</p>
          <button
            type="button"
            className="enem-button"
            onClick={() => {
              const latest = latestForSlot();
              if (latest) commit(advanceMockExam(latest, Date.now(), true));
            }}
          >
            Pular questão
          </button>
        </div>
      ) : (
        question && (
          <Quiz
            key={slot.requestId}
            question={question}
            requestId={slot.requestId}
            initialSelected={slot.prepared ?? undefined}
            position={`Simulado · Questão ${session.cursor + 1} de ${session.slots.length}`}
            disabledReason={expired ? "O tempo do simulado terminou." : undefined}
            showHints={session.config.hints}
            hint={MOCK_HINTS[question.area]}
            onHintUsed={() => {
              const latest = latestForSlot();
              if (latest) commit(markMockHint(latest));
            }}
            onSubmitPendingChange={setPending}
            onSubmitPrepared={(selected) => {
              const latest = latestForSlot();
              if (!latest) return false;
              const next = prepareMockAnswer(latest, selected, Date.now());
              if (next === latest) return false;
              return commit(next, true);
            }}
            onConfirmed={accept}
            onNext={() => {
              const latest = latestForSlot();
              if (!latest || pending) return;
              const active = latest.slots[latest.cursor];
              if (active?.answer) commit(advanceMockExam(latest, Date.now()));
              else commit(resumeMockExam(latest, attempts, Date.now()));
            }}
          />
        )
      )}
    </div>
  );
}

function MockBuilder({
  practice,
  initial,
  onStart,
  onCancel,
}: {
  practice: MockPractice;
  initial: MockConfig;
  onStart: (session: MockSession) => void;
  onCancel?: (() => void) | undefined;
}) {
  const [config, setConfig] = useState(initial);
  const [warning, setWarning] = useState("");
  const quota = mockQuota(practice, new Date());
  const eligible = mockEligibleQuestions(config, practice, new Date());
  const maxCount = Math.min(quota.remaining, mockPoolForLevel(eligible, config.difficulty).length);
  const validCount =
    Number.isInteger(config.count) && config.count >= 1 && config.count <= maxCount;
  const validTimer =
    config.minutes === null ||
    (Number.isInteger(config.minutes) && config.minutes >= 1 && config.minutes <= 600);
  const subjectFilter = new Set(config.subjects);

  function changeArea(area: Area, checked: boolean) {
    const areas = checked ? [...config.areas, area] : config.areas.filter((item) => item !== area);
    const allowed = new Set(areas.flatMap((item) => SUBJECTS[item]));
    setConfig({ ...config, areas, subjects: config.subjects.filter((item) => allowed.has(item)) });
  }

  return (
    <div className="space-y-5">
      <EnemHeading
        label="Prática / Simulados"
        title="Monte seu simulado"
        description="Escolha as áreas e pratique com questões oficiais. Seu simulado pode ser retomado neste navegador."
      />
      <form
        className="enem-card space-y-5 p-4 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!validCount || !validTimer || config.areas.length === 0) return;
          const next = createMockExam(config, practice);
          if (next) onStart(next);
          else
            setWarning(
              "A seleção ficou indisponível. Confira os filtros e a quantidade de questões.",
            );
        }}
      >
        <fieldset className="space-y-2">
          <legend className="enem-kicker">Áreas e matérias</legend>
          <p className="text-sm text-muted-foreground">
            Marque matérias para restringir a seleção. Sem esse filtro, entram também questões
            classificadas apenas por área.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {AREAS.map((area) => {
              const selected = config.areas.includes(area);
              return (
                <div key={area} className="rounded-lg border border-border px-3">
                  <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={selected}
                      onChange={(event) => changeArea(area, event.target.checked)}
                    />
                    {area}
                  </label>
                  {selected && (
                    <div className="flex flex-wrap gap-x-4 border-t pb-1">
                      {SUBJECTS[area]
                        .filter(
                          (subject) =>
                            !FOREIGN_LANGUAGES.some((language) => language === subject) ||
                            subject === config.foreignLanguage,
                        )
                        .map((subject) => (
                          <label key={subject} className="flex min-h-11 items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="size-4"
                              aria-label={subject === area ? "Matéria: " + subject : undefined}
                              checked={subjectFilter.has(subject)}
                              onChange={(event) =>
                                setConfig({
                                  ...config,
                                  subjects: event.target.checked
                                    ? [...config.subjects, subject]
                                    : config.subjects.filter((item) => item !== subject),
                                })
                              }
                            />
                            {subject}
                          </label>
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          {config.areas.includes("Linguagens") && (
            <label className="enem-filter">
              Língua estrangeira
              <select
                value={config.foreignLanguage}
                onChange={(event) => {
                  const language = FOREIGN_LANGUAGES.find((item) => item === event.target.value);
                  if (language)
                    setConfig({
                      ...config,
                      foreignLanguage: language,
                      subjects: config.subjects.map((subject) =>
                        subject === config.foreignLanguage ? language : subject,
                      ),
                    });
                }}
              >
                {FOREIGN_LANGUAGES.map((language) => (
                  <option key={language}>{language}</option>
                ))}
              </select>
            </label>
          )}
          <label className="enem-filter">
            Dificuldade
            <select
              value={config.difficulty}
              onChange={(event) => {
                const difficulty = MOCK_DIFFICULTIES.find((item) => item === event.target.value);
                if (difficulty) setConfig({ ...config, difficulty });
              }}
            >
              {MOCK_DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {MOCK_DIFFICULTY_LABELS[level]} · {mockPoolForLevel(eligible, level).length}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-bold text-muted-foreground">
            Número de questões
            <input
              className="enem-input w-full"
              type="number"
              min={1}
              max={Math.max(1, maxCount)}
              step={1}
              value={config.count || ""}
              onChange={(event) => setConfig({ ...config, count: Number(event.target.value) })}
            />
          </label>
          {config.minutes !== null && (
            <label className="grid gap-1.5 text-sm font-bold text-muted-foreground">
              Tempo total (minutos)
              <input
                className="enem-input w-full"
                type="number"
                min={1}
                max={600}
                step={1}
                value={config.minutes || ""}
                onChange={(event) => setConfig({ ...config, minutes: Number(event.target.value) })}
              />
            </label>
          )}
        </div>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              className="size-4"
              checked={config.minutes !== null}
              onChange={(event) =>
                setConfig({
                  ...config,
                  minutes: event.target.checked ? Math.max(1, config.count * 3) : null,
                })
              }
            />
            Usar cronômetro
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              className="size-4"
              checked={config.hints}
              onChange={(event) => setConfig({ ...config, hints: event.target.checked })}
            />
            Mostrar dicas de estratégia
          </label>
        </div>
        <div className="space-y-1 rounded-lg bg-muted p-3 text-sm" aria-live="polite">
          <p className="font-semibold">
            {maxCount > 0
              ? `Até ${maxCount} questões com a seleção atual.`
              : "Nenhuma questão disponível com a seleção atual."}
          </p>
          {!practice.hasPlus && (
            <p>
              Seu saldo gratuito hoje é de {quota.remaining} respostas. As respostas também contam
              para a prática diária.
            </p>
          )}
          <p>
            A dificuldade é uma estimativa editorial em {Object.keys(MOCK_DIFFICULTY).length}{" "}
            questões, sem nota TRI. O modo misto inclui questões sem classificação.
          </p>
          {config.minutes !== null && <p>O cronômetro continua ao fechar ou sair desta página.</p>}
        </div>
        {warning && (
          <p role="alert" className="text-sm font-semibold">
            {warning}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button
            className="enem-button"
            type="submit"
            disabled={!validCount || !validTimer || config.areas.length === 0}
          >
            Começar simulado →
          </button>
          {onCancel && (
            <button type="button" className="enem-button enem-button-secondary" onClick={onCancel}>
              Voltar ao resultado
            </button>
          )}
          {!practice.hasPlus && (
            <Link to="/planos-enem" className="enem-button enem-button-secondary">
              Conhecer o Plus
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}

function MockSummary({ session, onNew }: { session: MockSession; onNew: () => void }) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const result = mockResults(session);
  return (
    <div className="space-y-5">
      <EnemHeading
        label="Resumo / Simulado"
        title={session.finishReason === "tempo" ? "Tempo esgotado" : "Simulado finalizado"}
        description="Confira as respostas confirmadas e retome o estudo pelo banco de questões."
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Acertos", result.correct],
          ["Erros", result.wrong],
          ["Em branco", result.blank],
          ["Dicas abertas", result.hints],
        ].map(([label, value]) => (
          <div key={label} className="enem-card min-w-0 p-4">
            <p className="font-display text-2xl font-extrabold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <section className="enem-card space-y-3 p-4 sm:p-6">
        <h2 className="font-display text-xl font-extrabold">Resultado por área</h2>
        <ul className="space-y-2 text-sm">
          {AREAS.flatMap((area) => {
            const row = result.byArea.get(area);
            return row
              ? [
                  <li
                    key={area}
                    className="flex flex-wrap items-center justify-between gap-2 border-t pt-2"
                  >
                    <span className="font-bold">{area}</span>
                    <span>
                      {row.correct} acertos · {row.answered} de {row.total} respondidas
                    </span>
                  </li>,
                ]
              : [];
          })}
        </ul>
        <p className="text-sm text-muted-foreground">
          O resultado é uma contagem de acertos. As respostas confirmadas também entram no seu
          progresso.
        </p>
      </section>
      <details
        className="enem-card p-4"
        onToggle={(event) => setReviewOpen(event.currentTarget.open)}
      >
        <summary className="min-h-11 cursor-pointer py-2 font-bold">Rever as questões</summary>
        {reviewOpen && (
          <ol className="space-y-3">
            {session.slots.flatMap((slot, index) => {
              const question = QUESTIONS_BY_ID.get(slot.questionId);
              if (!question) return [];
              return [
                <li
                  key={slot.questionId}
                  className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm"
                >
                  <Link
                    to="/questoes"
                    search={{ questao: question.id }}
                    className="enem-source min-h-11 py-2 font-bold"
                  >
                    {index + 1}. {question.title}
                  </Link>
                  <div className="flex flex-wrap gap-1">
                    <Chip>
                      {slot.answer ? (slot.answer.correct ? "Acerto" : "Erro") : "Em branco"}
                    </Chip>
                    {slot.hintUsed && <Chip>Com dica</Chip>}
                  </div>
                </li>,
              ];
            })}
          </ol>
        )}
      </details>
      <div className="flex flex-wrap gap-3">
        <button className="enem-button" type="button" onClick={onNew}>
          Montar outro simulado
        </button>
        <Link to="/progresso-enem" className="enem-button enem-button-secondary">
          Ver meu progresso
        </Link>
      </div>
    </div>
  );
}
