import { Award, Clock3, Flame, Lock, Medal, Swords, Users, type LucideIcon } from "lucide-react";
import { Mascot } from "@/components/volta/Mascot";
import type { RewardItem, RewardKind } from "@/lib/arena/types";
import { useArenaRewards } from "@/lib/arena/use-arena-data";
import { ArenaErrorNotice, ArenaSkeleton, StatusBadge, arenaCard } from "./primitives";

const KIND_LABEL: Record<RewardKind, string> = {
  medal: "Medalhas",
  title: "Títulos",
  inventory: "Inventário",
  season: "Temporada",
};

const ICON_BY_ID: Record<string, LucideIcon> = {
  constancia: Flame,
  duelista: Swords,
  "rumo-ouro": Medal,
  "sempre-perto": Users,
  platina: Award,
  "mestre-foco": Clock3,
};

export function RewardsPanel({ userId }: { userId: string | null }) {
  const { loading, result } = useArenaRewards(userId);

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

  const items = result?.data?.items ?? [];
  const unlocked = items.filter((item) => item.unlocked);
  const locked = items.filter((item) => !item.unlocked);

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[1.7rem] bg-mint p-7">
        <p className="text-[0.65rem] font-bold uppercase tracking-widest text-mint-foreground">
          Recompensas da Arena
        </p>
        <h2 className="mt-3 max-w-xl font-display text-2xl font-extrabold">
          Celebre cada conquista. ✦
        </h2>
        <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
          Medalhas, títulos e itens cosméticos. Sem necessidade de gastar dinheiro. Desbloqueios só
          com progresso real e validado.
        </p>
        <Mascot
          stage={3}
          float={false}
          className="pointer-events-none absolute -bottom-8 -right-6 hidden w-[160px] opacity-70 motion-reduce:opacity-80 sm:block"
        />
      </section>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(KIND_LABEL) as RewardKind[]).map((kind) => (
          <StatusBadge key={kind} tone="primary">
            {KIND_LABEL[kind]}
          </StatusBadge>
        ))}
      </div>

      <section>
        <h2 className="font-display text-lg font-extrabold">Seu mural de conquistas</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {unlocked.length === 0
            ? "Nenhuma recompensa desbloqueada ainda — o catálogo abaixo mostra as regras planejadas."
            : `${unlocked.length} desbloqueada(s).`}
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <RewardCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {locked.length > 0 && (
        <section className={`${arenaCard} p-6`}>
          <h2 className="font-display text-lg font-extrabold">Regras de desbloqueio</h2>
          <ul className="mt-4 space-y-3">
            {locked.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-border px-4 py-3 text-sm"
              >
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.unlockRule}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function RewardCard({ item }: { item: RewardItem }) {
  const Icon = ICON_BY_ID[item.id] ?? Award;
  const tone = item.unlocked ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground";

  return (
    <article className={`${arenaCard} p-6 ${item.unlocked ? "" : "opacity-90"}`}>
      <span className={`grid h-14 w-14 place-items-center rounded-2xl ${tone}`}>
        {item.unlocked ? (
          <Icon className="h-7 w-7" aria-hidden />
        ) : (
          <Lock className="h-6 w-6" aria-hidden />
        )}
      </span>
      <p className="mt-4 text-[0.65rem] font-bold uppercase tracking-wider text-subtle">
        {KIND_LABEL[item.kind]}
      </p>
      <h3 className="mt-2 font-display text-lg font-extrabold">{item.title}</h3>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">{item.description}</p>
      <div className="mt-4">
        <StatusBadge tone={item.unlocked ? "mint" : "muted"}>
          {item.unlocked ? "Desbloqueada" : "Bloqueada · em preparação"}
        </StatusBadge>
      </div>
    </article>
  );
}
