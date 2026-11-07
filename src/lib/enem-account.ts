import { PendingAttemptConflict } from "./enem/contracts";
import { useCallback, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { enemStudySnapshot, enemSubmitAttempt, enemStudySolution } from "./enem.functions";
import type { Attempt } from "./enem/attempts";
import type { StudySnapshot } from "./enem/contracts";

type Guard = {
  userId: string | undefined;
  epoch: number;
  current: (epoch: number) => boolean;
  getIdentity: () => string;
};

// The shared store owns account data. The guest provider remains browser-only.
export function useEnemAccount({ userId, epoch, current, getIdentity }: Guard) {
  const read = useServerFn(enemStudySnapshot);
  const submit = useServerFn(enemSubmitAttempt);
  const readSolution = useServerFn(enemStudySolution);
  const [saved, setSaved] = useState<{ epoch: number; value: StudySnapshot } | null>(null);
  const [failed, setFailed] = useState<{ epoch: number; message: string } | null>(null);
  const request = useRef(0);
  const mutation = useRef(0);
  const pending = useRef(new Map<string, { requestId: string; selected: number }>());
  const valid = useCallback(
    () => Boolean(userId) && current(epoch) && getIdentity() === `user:${userId}`,
    [userId, epoch, current, getIdentity],
  );
  const reload = useCallback(async () => {
    if (!userId || !valid()) return;
    const serial = ++request.current;
    const version = mutation.current;
    try {
      const result = await read({ data: { userId } });
      if (!valid() || serial !== request.current) return;
      if ("error" in result) throw new Error(result.error);
      if (result.snapshot.userId !== userId) throw new Error("Sua sessão mudou.");
      if (version === mutation.current) setSaved({ epoch, value: result.snapshot });
      setFailed(null);
    } catch (error) {
      if (valid() && serial === request.current && version === mutation.current)
        setFailed({
          epoch,
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível carregar sua prática. Tente novamente.",
        });
    }
  }, [userId, epoch, valid, read]);
  const record = useCallback(
    async (attempt: Attempt, requestId: string) => {
      if (!userId || !valid()) throw new Error("Sua sessão mudou. Reabra a página.");
      // Keep an uncertain submission across route remounts in this session.
      const key = `${epoch}:${userId}:${attempt.questionId}`;
      const previous = pending.current.get(key);
      if (previous && previous.selected !== attempt.selected)
        throw new PendingAttemptConflict(previous.selected);
      const entry = previous ?? { requestId, selected: attempt.selected };
      pending.current.set(key, entry);
      const result = await submit({
        data: {
          userId,
          requestId: entry.requestId,
          questionId: attempt.questionId,
          selected: attempt.selected,
        },
      });
      if (!valid()) throw new Error("Sua sessão mudou. Reabra a página.");
      if ("error" in result) {
        if (result.code && pending.current.get(key) === entry) pending.current.delete(key);
        throw new Error(result.error);
      }
      const correction = result.correction;
      if (pending.current.get(key) === entry) pending.current.delete(key);
      mutation.current++;
      setSaved((previous) => {
        if (!valid()) return previous;
        const attempts =
          previous?.epoch === epoch && previous.value.userId === userId
            ? previous.value.attempts
            : [];
        const { id, questionId, selected, correct, at } = correction;
        return {
          epoch,
          value: {
            userId,
            hasPlus: correction.hasPlus,
            attempts: [
              ...attempts.filter((row) => row.id !== id),
              { id, questionId, selected, correct, at },
            ].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)),
          },
        };
      });
      setFailed(null);
      return correction;
    },
    [userId, epoch, valid, submit],
  );
  const solution = useCallback(
    async (questionId: string) => {
      if (!userId || !valid()) throw new Error("Sua sessão mudou. Reabra a página.");
      const result = await readSolution({ data: { userId, questionId } });
      if (!valid()) throw new Error("Sua sessão mudou. Reabra a página.");
      if ("error" in result) throw new Error(result.error);
      return result.solution;
    },
    [userId, valid, readSolution],
  );
  const snapshot =
    saved?.epoch === epoch && saved.value.userId === userId && valid() ? saved.value : null;
  return {
    ready: snapshot !== null,
    error: failed?.epoch === epoch && valid() ? failed.message : null,
    attempts: snapshot?.attempts ?? [],
    hasPlus: snapshot?.hasPlus ?? false,
    record,
    solution,
    reload,
  };
}
