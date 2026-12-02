import { useContext, useEffect, useState, type ReactNode } from "react";
import { keyFor, readAttempts, writeAttempts, type Attempt } from "@/lib/enem/attempts";

import { PracticeContext } from "./context";

const Context = PracticeContext;

export function PracticeProvider({
  owner,
  hasPlus,
  children,
}: {
  owner: string;
  hasPlus: boolean;
  children: ReactNode;
}) {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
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
  }, [owner]);

  function record(attempt: Attempt) {
    if (!ready) return false;
    try {
      const storage = window.localStorage;
      const next = [...readAttempts(storage, owner), attempt];
      writeAttempts(storage, owner, next);
      setAttempts(next);
      return true;
    } catch {
      return false;
    }
  }

  return (
    <Context.Provider value={{ ready, hasPlus, attempts, record }}>{children}</Context.Provider>
  );
}

export function usePractice() {
  const practice = useContext(Context);
  if (!practice) throw new Error("PracticeProvider ausente");
  return practice;
}
