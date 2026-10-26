import { useState } from "react";
import { Search, UserPlus, Users } from "lucide-react";
import { useArenaFriends } from "@/lib/arena/use-arena-data";
import {
  ArenaEmptyState,
  ArenaErrorNotice,
  ArenaSkeleton,
  DisabledAction,
  StatusBadge,
  arenaCard,
} from "./primitives";

export function FriendsPanel({ userId }: { userId: string | null }) {
  const { loading, result } = useArenaFriends(userId);
  const [query, setQuery] = useState("");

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

  const friends = result?.data?.friends ?? [];
  const incoming = result?.data?.incoming ?? [];
  const outgoing = result?.data?.outgoing ?? [];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section className={`${arenaCard} p-6`}>
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-mint-foreground">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold">Foco em companhia</h2>
            <p className="text-xs text-muted-foreground">
              Conexões e rivalidades saudáveis — com privacidade.
            </p>
          </div>
        </div>

        <label className="mt-6 block">
          <span className="sr-only">Pesquisar usuários</span>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled
              placeholder="Pesquisa disponível após o backend social"
              className="min-h-11 w-full rounded-xl border border-border bg-muted pl-10 pr-3 text-sm text-muted-foreground opacity-80"
              aria-describedby="arena-friends-search-hint"
            />
          </span>
          <span id="arena-friends-search-hint" className="mt-2 block text-[0.7rem] text-subtle">
            A busca e os convites ficam desabilitados até a integração segura.
          </span>
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          <DisabledAction
            label="Convidar amigo"
            reason="Convites sociais ainda não estão disponíveis."
          />
        </div>

        {friends.length === 0 ? (
          <ArenaEmptyState
            icon={UserPlus}
            title="Seus amigos terão um espaço aqui"
            description="Convites, solicitações e comparações exigem uma camada social com permissões e privacidade. Essa integração ainda não está ativa."
          />
        ) : (
          <ul className="mt-6 divide-y divide-border rounded-2xl border border-border">
            {friends.map((friend) => (
              <li
                key={friend.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <span className="flex items-center gap-3 text-sm font-semibold">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-primary-soft text-primary">
                    {friend.user.displayName.charAt(0).toUpperCase()}
                  </span>
                  {friend.user.displayName}
                </span>
                <DisabledAction
                  label="Remover"
                  reason="Remoção de amigos exige o backend social."
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="space-y-5">
        <section className={`${arenaCard} p-6`}>
          <h2 className="font-display text-lg font-extrabold">Solicitações recebidas</h2>
          {incoming.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Nenhuma solicitação por enquanto.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {incoming.map((item) => (
                <li key={item.id} className="rounded-xl border border-border p-3 text-sm">
                  <p className="font-semibold">{item.user.displayName}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <DisabledAction label="Aceitar" reason="Aceite depende do backend." />
                    <DisabledAction label="Recusar" reason="Recusa depende do backend." />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${arenaCard} p-6`}>
          <h2 className="font-display text-lg font-extrabold">Solicitações enviadas</h2>
          {outgoing.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Nenhum convite pendente.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {outgoing.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
                >
                  <span className="font-semibold">{item.user.displayName}</span>
                  <StatusBadge>Pendente</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${arenaCard} p-5`}>
          <p className="text-xs leading-6 text-muted-foreground">
            Privacidade: perfis só entram em listas de amigos e rankings sociais com consentimento
            explícito. Visitantes não participam da Arena social.
          </p>
        </section>
      </div>
    </div>
  );
}
