import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { keyFor, readAttempts, writeAttempts, type Attempt } from "@/lib/enem/attempts";

import type { OptionReasons } from "@/lib/enem/option-feedback.server";

export type PracticeCorrection = {
  id?: string;
  at?: string;
  answerIndex: number;
  explanation: readonly string[] | null;
  correct: boolean;
  optionExplanations?: OptionReasons;
};

export type PracticeSolution = {
  answerIndex: number;
  explanation: readonly string[];
  optionExplanations?: OptionReasons;
};

export type PracticeRemote = {
  ready: boolean;
  error: string | null;
  hasPlus: boolean;
  attempts: Attempt[];
  record: (attempt: Attempt, requestId: string) => Promise<PracticeCorrection>;
  reload: () => void;
  solution: (questionId: string) => Promise<PracticeSolution>;
};

type Practice = {
  owner: string;
  ready: boolean;
  hasPlus: boolean;
  attempts: Attempt[];
  source: "account" | "browser";
  error: string | null;
  reload: () => void;
  solution: (questionId: string) => Promise<PracticeSolution>;
  record: (attempt: Attempt, requestId: string) => boolean | Promise<PracticeCorrection>;
};

const Context = createContext<Practice | null>(null);

export function PracticeProvider({
  owner,
  hasPlus,
  remote,
  children,
}: {
  owner: string;
  hasPlus: boolean;
  remote?: PracticeRemote | null;
  children: ReactNode;
}) {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [ready, setReady] = useState(false);

  const reload = remote?.reload;

  useEffect(() => {
    if (reload) {
      reload();
      return;
    }
    const load = () => {
      try {
        setAttempts(readAttempts(window.localStorage, owner));
      } catch {
        setAttempts([]);
      }
    };
    load();
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === keyFor(owner) || event.key === null) load();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [owner, reload]);

  function record(attempt: Attempt, requestId: string) {
    if (!ready) return false;
    try {
      const storage = window.localStorage;
      const current = readAttempts(storage, owner);
      const existing = current.find((row) => row.id === requestId);
      if (existing)
        return existing.questionId === attempt.questionId && existing.selected === attempt.selected;
      const next = [...current, { ...attempt, id: requestId }];
      writeAttempts(storage, owner, next);
      setAttempts(next);
      return true;
    } catch {
      return false;
    }
  }

  const value: Practice = remote
    ? { ...remote, owner, source: "account" }
    : {
        owner,
        ready,
        hasPlus,
        attempts,
        record,
        source: "browser",
        error: null,
        reload: () => {},
        solution: async (questionId) => {
          const { QUESTIONS_BY_ID } = await import("@/lib/enem/catalog");
          const question = QUESTIONS_BY_ID.get(questionId);
          if (!question) throw new Error("Questão indisponível.");
          return { answerIndex: question.answer, explanation: question.explanation };
        },
      };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePractice() {
  const practice = useContext(Context);
  if (!practice) throw new Error("PracticeProvider ausente");
  return practice;
}

export function PracticeFeedback() {
  const { error, reload } = usePractice();
  return error ? (
    <section className="enem-card space-y-3 p-5" aria-label="Histórico indisponível">
      <p role="alert">{error}</p>
      <button type="button" className="enem-button" onClick={reload}>
        Tentar carregar novamente
      </button>
    </section>
  ) : (
    <p role="status">Carregando sua prática…</p>
  );
}
