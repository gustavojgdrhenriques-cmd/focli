import { useState } from "react";
import { Clock3, Swords } from "lucide-react";
import { arenaService } from "@/lib/arena/service";
import type { Duel, DuelStatus } from "@/lib/arena/types";
import {
  useArenaDuels,
  useArenaFriends,
  useArenaOverview,
  useArenaRefresh,
} from "@/lib/arena/use-arena-data";
import {
  ArenaEmptyState,
  ArenaErrorNotice,
  ArenaSkeleton,
  StatusBadge,
  arenaCard,
} from "./primitives";

const STATUS_LABEL: Record<DuelStatus, string> = {
  pending: "Convite pendente",
  active: "Em andamento",
  declined: "Recusado",
  expired: "Expirado",
  cancelled: "Cancelado",
  completed: "Concluído",
};

const STATUS_TONE: Record<DuelStatus, "muted" | "primary" | "mint" | "gold" | "peach" | "rose"> = {
  pending: "gold",
  active: "primary",
  declined: "rose",
  expired: "muted",
  cancelled: "muted",
  completed: "mint",
};

export function DuelsPanel({ userId }: { userId: string | null }) {
  const { loading, result } = useArenaDuels(userId);
  const friends = useArenaFriends(userId);
  const overview = useArenaOverview(userId);
  const { refresh } = useArenaRefresh();
  const [opponentId, setOpponentId] = useState("");
  const [goalMinutes, setGoalMinutes] = useState(25);
  const [durationHours, setDurationHours] = useState(24);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState(false);

  const report = (message: string, error = false) => {
    setFeedback(message);
    setFeedbackError(error);
  };

  const afterAction = async (
    id: string,
    action: () => Promise<{ status: string; message?: string }>,
  ) => {
    setPendingId(id);
    const next = await action();
    setPendingId(null);
    if (next.status === "ready") {
      report(next.message ?? "Pronto.");
      refresh();
      return;
    }
    report(next.message ?? "Não foi possível concluir a ação.", true);
  };

  if (loading || friends.loading) {
    return (
      <div className={arenaCard}>
        <ArenaSkeleton rows={4} />
      </div>
    );
  }

  if (result?.status === "error" || result?.status === "unavailable") {
    return <ArenaErrorNotice message={result.message} />;
  }

  const active = result?.data?.active ?? [];
  const pending = result?.data?.pending ?? [];
  const history = result?.data?.history ?? [];
  const hasAny = active.length + pending.length + history.length > 0;
  const accepted = friends.result?.data?.friends ?? [];
  const member = overview.result?.data?.member ?? null;
  const canCreate = userId != null && member != null && member.allowDuels && accepted.length > 0;
  const createReason = !userId
    ? "Entre na sua conta para criar um duelo."
    : !member
      ? "Entre na Arena antes de desafiar alguém."
      : !member.allowDuels
        ? "Ligue a permissão de duelos na sua adesão."
        : accepted.length === 0
          ? "É preciso uma amizade aceita para desafiar."
          : "";

  return (
    <div className="space-y-5">
      <section className={`${arenaCard} p-6`}>
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-peach text-peach-foreground">
            <Swords className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold">Duelo de foco</h2>
            <p className="text-xs text-muted-foreground">
              Estude junto, avance no seu ritmo — sem apostas. Os dois precisam permitir duelos.
            </p>
          </div>
        </div>

        <form
          className="mt-6 grid gap-4 md:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canCreate || creating || !opponentId) return;
            setCreating(true);
            void arenaService
              .createDuel({ opponentId, goalMinutes, durationHours })
              .then((next) => {
                setCreating(false);
                if (next.status === "ready") {
                  report(next.message ?? "Convite de duelo enviado.");
                  refresh();
                  return;
                }
                report(next.message, true);
              });
          }}
        >
          <label className="rounded-2xl border border-border bg-primary-softer p-4 text-xs">
            <span className="font-bold text-primary">Escolher amigo</span>
            <select
              value={opponentId}
              onChange={(event) => setOpponentId(event.target.value)}
              disabled={!canCreate}
              className="mt-2 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm"
            >
              <option value="">Selecione</option>
              {accepted.map((friend) => (
                <option key={friend.user.id} value={friend.user.id}>
                  @{friend.user.displayName}
                </option>
              ))}
            </select>
          </label>
          <label className="rounded-2xl border border-border bg-primary-softer p-4 text-xs">
            <span className="font-bold text-primary">Meta de foco</span>
            <input
              type="number"
              min={5}
              max={240}
              value={goalMinutes}
              disabled={!canCreate}
              onChange={(event) => setGoalMinutes(Number(event.target.value))}
              className="mt-2 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm"
            />
            <span className="mt-2 block text-[0.7rem] text-muted-foreground">
              Entre 5 e 240 minutos.
            </span>
          </label>
          <label className="rounded-2xl border border-border bg-primary-softer p-4 text-xs">
            <span className="font-bold text-primary">Prazo</span>
            <input
              type="number"
              min={1}
              max={168}
              value={durationHours}
              disabled={!canCreate}
              onChange={(event) => setDurationHours(Number(event.target.value))}
              className="mt-2 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm"
            />
            <span className="mt-2 block text-[0.7rem] text-muted-foreground">
              De 1 a 168 horas. Convites expiram em 48 horas.
            </span>
          </label>
          <div className="md:col-span-3">
            <button
              type="submit"
              className="btn-primary min-h-11 px-5 text-xs"
              disabled={!canCreate || creating || !opponentId}
            >
              {creating ? "Enviando convite..." : "Criar duelo"}
            </button>
            {!canCreate && <p className="mt-2 text-[0.7rem] text-subtle">{createReason}</p>}
          </div>
        </form>
        {feedback && (
          <p
            role={feedbackError ? "alert" : "status"}
            className="mt-4 text-xs text-muted-foreground"
          >
            {feedback}
          </p>
        )}
      </section>

      {!hasAny ? (
        <section className={arenaCard}>
          <ArenaEmptyState
            icon={Swords}
            title="Nenhum duelo ainda"
            description="Convites, duelos ativos e o histórico aparecem aqui com os dados da sua conta. Não há partidas de exemplo."
            actionToFocus
          />
        </section>
      ) : (
        <>
          <DuelList
            title="Duelos ativos"
            items={active}
            empty="Nenhum duelo ativo."
            pendingId={pendingId}
            onFinish={(id) => void afterAction(id, () => arenaService.finishDuel(id))}
          />
          <DuelList
            title="Convites pendentes"
            items={pending}
            empty="Nenhum convite aguardando resposta."
            pendingId={pendingId}
            onRespond={(id, decision) =>
              void afterAction(id, () => arenaService.respondDuel(id, decision))
            }
            onCancel={(id) => void afterAction(id, () => arenaService.cancelDuel(id))}
          />
          <DuelList
            title="Resultados e histórico"
            items={history}
            empty="Sem histórico ainda."
            pendingId={pendingId}
          />
        </>
      )}
    </div>
  );
}

function deadlinePassed(value: string | null): boolean {
  if (!value) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && time <= Date.now();
}

function DuelList({
  title,
  items,
  empty,
  pendingId,
  onRespond,
  onCancel,
  onFinish,
}: {
  title: string;
  items: Duel[];
  empty: string;
  pendingId: string | null;
  onRespond?: (id: string, decision: "accept" | "decline") => void;
  onCancel?: (id: string) => void;
  onFinish?: (id: string) => void;
}) {
  return (
    <section className={`${arenaCard} p-6`}>
      <h2 className="font-display text-lg font-extrabold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((duel) => {
            const busy = pendingId === duel.id;
            return (
              <li key={duel.id} className="rounded-2xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-base font-bold">
                      Você ×{" "}
                      {duel.opponent.displayName === "Participante"
                        ? "Participante"
                        : `@${duel.opponent.displayName}`}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden />
                      Meta: {duel.goalMinutes} min
                      {duel.durationHours ? ` · ${duel.durationHours} h` : ""}
                      {duel.deadlineAt
                        ? ` · prazo ${new Date(duel.deadlineAt).toLocaleDateString("pt-BR")}`
                        : ""}
                    </p>
                  </div>
                  <StatusBadge tone={STATUS_TONE[duel.status]}>
                    {STATUS_LABEL[duel.status]}
                  </StatusBadge>
                </div>
                {(duel.myProgressMinutes != null || duel.opponentProgressMinutes != null) && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Progresso confirmado: você {duel.myProgressMinutes ?? "—"} min ·{" "}
                    {duel.opponent.displayName} {duel.opponentProgressMinutes ?? "—"} min
                  </p>
                )}
                {duel.awaitingMyResponse && onRespond && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-primary min-h-11 px-4 text-xs"
                      disabled={busy}
                      onClick={() => onRespond(duel.id, "accept")}
                    >
                      {busy ? "Aguarde..." : "Aceitar"}
                    </button>
                    <button
                      type="button"
                      className="btn-outline min-h-11 px-4 text-xs"
                      disabled={busy}
                      onClick={() => onRespond(duel.id, "decline")}
                    >
                      Recusar
                    </button>
                  </div>
                )}
                {duel.canCancel && onCancel && (
                  <div className="mt-3">
                    <button
                      type="button"
                      className="btn-outline min-h-11 px-4 text-xs"
                      disabled={busy}
                      onClick={() => onCancel(duel.id)}
                    >
                      {busy ? "Cancelando..." : "Cancelar convite"}
                    </button>
                  </div>
                )}
                {duel.status === "active" && deadlinePassed(duel.deadlineAt) && onFinish && (
                  <div className="mt-3">
                    <button
                      type="button"
                      className="btn-primary min-h-11 px-4 text-xs"
                      disabled={busy}
                      onClick={() => onFinish(duel.id)}
                    >
                      {busy ? "Apurando..." : "Apurar resultado"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
