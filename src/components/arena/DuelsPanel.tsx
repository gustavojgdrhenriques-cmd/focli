import { Clock3, Swords } from "lucide-react";
import type { Duel, DuelStatus } from "@/lib/arena/types";
import { useArenaDuels } from "@/lib/arena/use-arena-data";
import {
  ArenaEmptyState,
  ArenaErrorNotice,
  ArenaSkeleton,
  DisabledAction,
  StatusBadge,
  arenaCard,
} from "./primitives";

const STATUS_LABEL: Record<DuelStatus, string> = {
  pending: "Convite pendente",
  accepted: "Aceito",
  declined: "Recusado",
  expired: "Expirado",
  active: "Em andamento",
  completed: "Concluído",
};

const STATUS_TONE: Record<DuelStatus, "muted" | "primary" | "mint" | "gold" | "peach" | "rose"> = {
  pending: "gold",
  accepted: "mint",
  declined: "rose",
  expired: "muted",
  active: "primary",
  completed: "mint",
};

export function DuelsPanel({ userId }: { userId: string | null }) {
  const { loading, result } = useArenaDuels(userId);

  if (loading) {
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

  return (
    <div className="space-y-5">
      <section className={`${arenaCard} p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-peach text-peach-foreground">
              <Swords className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold">Duelo de foco</h2>
              <p className="text-xs text-muted-foreground">
                Estude junto, avance no seu ritmo — sem apostas.
              </p>
            </div>
          </div>
          <DisabledAction label="Criar duelo" reason="Criação de duelos aguarda o backend Codex." />
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <ConfigHint title="Escolher amigo" text="Só amigos aceitos poderão ser desafiados." />
          <ConfigHint
            title="Meta de foco"
            text="Defina minutos elegíveis validados pelo servidor."
          />
          <ConfigHint title="Prazo" text="Convites expiram automaticamente se não forem aceitos." />
        </div>
      </section>

      {!hasAny ? (
        <section className={arenaCard}>
          <ArenaEmptyState
            icon={Swords}
            title="Desafios 1 × 1 estão chegando"
            description="Os duelos terão metas, prazos, aceite de convite e apuração por tempo de foco validado. Ainda não é possível criar partidas reais."
            actionToFocus
          />
        </section>
      ) : (
        <>
          <DuelList title="Duelos ativos" items={active} empty="Nenhum duelo ativo." />
          <DuelList
            title="Convites pendentes"
            items={pending}
            empty="Nenhum convite aguardando resposta."
            showRespond
          />
          <DuelList title="Resultados e histórico" items={history} empty="Sem histórico ainda." />
        </>
      )}
    </div>
  );
}

function ConfigHint({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-border bg-primary-softer p-4">
      <p className="text-xs font-bold text-primary">{title}</p>
      <p className="mt-2 text-[0.7rem] leading-5 text-muted-foreground">{text}</p>
    </div>
  );
}

function DuelList({
  title,
  items,
  empty,
  showRespond = false,
}: {
  title: string;
  items: Duel[];
  empty: string;
  showRespond?: boolean;
}) {
  return (
    <section className={`${arenaCard} p-6`}>
      <h2 className="font-display text-lg font-extrabold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((duel) => (
            <li key={duel.id} className="rounded-2xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-base font-bold">
                    Você × {duel.opponent.displayName}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden />
                    Meta: {duel.goalMinutes} min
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
                  Progresso: você {duel.myProgressMinutes ?? "—"} min · {duel.opponent.displayName}{" "}
                  {duel.opponentProgressMinutes ?? "—"} min
                </p>
              )}
              {showRespond && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <DisabledAction label="Aceitar" reason="Resposta de duelo aguarda backend." />
                  <DisabledAction label="Recusar" reason="Resposta de duelo aguarda backend." />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
