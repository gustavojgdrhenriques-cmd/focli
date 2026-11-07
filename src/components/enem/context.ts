import { createContext } from "react";
import type { Attempt } from "@/lib/enem/attempts";
import type { Correction } from "@/lib/enem/remote";

export type Practice = {
  ready: boolean;
  hasPlus: boolean;
  attempts: Attempt[];
  record: (attempt: Attempt, requestId?: string) => boolean | Promise<Correction>;
};

export const PracticeContext = createContext<Practice | null>(null);
