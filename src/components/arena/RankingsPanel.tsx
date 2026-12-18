import { useState } from "react";
import { Medal, ShieldCheck, Trophy } from "lucide-react";
import type { RankingBoard, RankingScope } from "@/lib/arena/types";
import { useArenaRanking } from "@/lib/arena/use-arena-data";
import { ArenaEmptyState, ArenaErrorNotice, ArenaSkeleton, arenaCard } from "./primitives";

/** Escopos reais do backend: ranking semanal em global / amigos / liga. */
const SCOPES: { id: RankingScope; label: string }[] = [
  { id: "global", label: "Semanal global" },
  { id: "friends", label: "Amigos" },
  { id: "league", label: "Por liga" },
];

export function RankingsPanel({
  userId,
  displayName,
}: {
  userId: string | null;
  displayName: string;
}) {
  const [scope, setScope] = useState<RankingScope>("global");
  const { loading, result } = useArenaRanking(userId, scope);

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Escopos de ranking" className="flex flex-wrap gap-2">
        {SCOPES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={scope === item.id}
            onClick={() => setScope(item.id)}
            className="inline-flex min-h-11 max-w-full items-center rounded-lg border border-input bg-card px-3 py-2 text-sm font-semibold aria-selected:border-primary aria-selected:bg-primary aria-selected:text-primary-foreground"
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className={`${arenaCard} p-4 sm:p-6`}>
          <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.17em] text-primary">
            Ranking semanal
          </p>
          <h2 className="mt-2 font-display text-xl font-extrabold tracking-tight">
            Cada passo conta ✦
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Semana UTC (segunda a domingo). Pontuação = minutos competitivos validados nesta semana.
            A classificação acumulada da temporada fica em Ligas e temporadas.
          </p>

          {loading ? (
            <ArenaSkeleton rows={4} className="mt-4 px-0" />
          ) : result?.status === "error" || result?.status === "unavailable" ? (
            <div className="mt-4">
              <ArenaErrorNotice message={result.message} />
            </div>
          ) : result?.data?.entries?.length ? (
            <>
              <Podium entries={result.data.entries.slice(0, 3)} />
              <ol className="mt-6 divide-y divide-border rounded-2xl border border-border">
                {result.data.entries.map((entry) => (
                  <li
                    key={entry.user.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${
                      entry.isCurrentUser ? "bg-primary-softer" : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2 sm:gap-3">
                      <span className="w-6 shrink-0 text-center font-display font-bold text-primary">
                        {entry.rank}
                      </span>
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary sm:size-9">
                        {entry.user.displayName.charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 break-words">
                        {entry.user.displayName}
                        {entry.isCurrentUser && (
                          <span className="ml-1 text-xs font-bold text-primary">você</span>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 font-display font-bold">{entry.score}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <ArenaEmptyState
              icon={Trophy}
              title="Ainda não há classificação disponível"
              description={
                result?.message ??
                "O ranking mostra só minutos competitivos validados. Não há participantes de exemplo."
              }
              actionToFocus
            />
          )}
        </section>

        <aside className={`${arenaCard} p-4 sm:p-6`}>
          <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.17em] text-primary">
            Seu desempenho
          </p>
          <h2 className="mt-2 break-words font-display text-xl font-extrabold">{displayName}</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {result?.data?.currentUserRank != null
              ? "Sua colocação vem do ranking oficial, mesmo quando você não está nesta página."
              : "Sem colocação nesta lista. Isso acontece se o ranking estiver privado ou se ainda não houver minutos válidos."}
          </p>
          <div className="mt-8 rounded-xl bg-mint p-4 text-xs leading-6 text-mint-foreground">
            <ShieldCheck className="mb-2 h-5 w-5" aria-hidden />
            Pontos novos vêm de questões respondidas, somados ao foco já validado. Sem XP duplicado
            e sem placares inventados.
          </div>
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-border p-4">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-gold text-gold-foreground">
              <Medal className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-[0.7rem] text-muted-foreground">Posição atual</p>
              <p className="font-display text-lg font-extrabold">
                {result?.data?.currentUserRank != null
                  ? `#${result.data.currentUserRank}${result.data.total > 0 ? ` de ${result.data.total}` : ""}`
                  : "Sem colocação"}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Podium({ entries }: { entries: NonNullable<RankingBoard["entries"]> }) {
  const second = entries[1];
  const first = entries[0];
  const third = entries[2];
  if (!second || !first || !third) return null;
  const order = [second, first, third] as const;
  const heights = ["h-24", "h-32", "h-20"] as const;
  return (
    <div
      className="mt-8 grid grid-cols-3 items-end gap-2 sm:gap-3 sm:px-2"
      aria-label="Pódio semanal"
    >
      {order.map((entry, index) => (
        <div key={entry.user.id} className="flex min-w-0 flex-col items-center text-center">
          <span className="grid size-9 place-items-center rounded-full bg-primary-soft font-display text-sm font-bold text-primary sm:size-12">
            {entry.user.displayName.charAt(0).toUpperCase()}
          </span>
          <p className="mt-2 max-w-full truncate text-xs font-semibold">{entry.user.displayName}</p>
          <p className="text-[0.65rem] text-muted-foreground">{entry.score} pts</p>
          <div
            className={`mt-3 flex w-full items-start justify-center rounded-t-2xl bg-primary-soft/80 pt-3 font-display text-lg font-extrabold text-primary ${heights[index]}`}
          >
            {entry.rank}º
          </div>
        </div>
      ))}
    </div>
  );
}
