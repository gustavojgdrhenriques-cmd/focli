import { useState } from "react";
import { Search, UserPlus, Users } from "lucide-react";
import { arenaService } from "@/lib/arena/service";
import type { ArenaUserSummary } from "@/lib/arena/types";
import { useArenaBlockedUsers, useArenaFriends, useArenaRefresh } from "@/lib/arena/use-arena-data";
import {
  ArenaEmptyState,
  ArenaErrorNotice,
  ArenaSkeleton,
  StatusBadge,
  arenaCard,
} from "./primitives";

export function FriendsPanel({ userId }: { userId: string | null }) {
  const { loading, result } = useArenaFriends(userId);
  const blocked = useArenaBlockedUsers(userId);
  const { refresh } = useArenaRefresh();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<ArenaUserSummary[] | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [confirmBlock, setConfirmBlock] = useState<ArenaUserSummary | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState(false);

  const report = (message: string, error = false) => {
    setFeedback(message);
    setFeedbackError(error);
  };

  const runSearch = () => {
    if (!userId || searching) return;
    setSearching(true);
    setResults(null);
    void arenaService.searchUsers(userId, query).then((next) => {
      setSearching(false);
      if (next.status === "error" || next.status === "unavailable") {
        setResults([]);
        report(next.message, true);
        return;
      }
      setResults(next.data?.results ?? []);
      report(
        next.data?.results.length
          ? `${next.data.results.length} handle(s) encontrado(s).`
          : (next.message ?? "Nenhum handle encontrado."),
        false,
      );
    });
  };

  const mutate = async (
    id: string,
    action: () => Promise<{ status: string; message?: string }>,
  ) => {
    setPendingId(id);
    const next = await action();
    setPendingId(null);
    if (next.status === "ready") {
      report(next.message ?? "Pronto.");
      setConfirmRemove(null);
      setConfirmBlock(null);
      setResults(null);
      refresh();
      return;
    }
    report(next.message ?? "Não foi possível concluir a ação.", true);
  };

  if (loading || blocked.loading) {
    return (
      <div className={arenaCard}>
        <ArenaSkeleton rows={4} />
      </div>
    );
  }

  if (result?.status === "error" || result?.status === "unavailable") {
    return <ArenaErrorNotice message={result.message} />;
  }
  if (blocked.result?.status === "error" || blocked.result?.status === "unavailable") {
    return <ArenaErrorNotice message={blocked.result.message} />;
  }

  const friends = result?.data?.friends ?? [];
  const incoming = result?.data?.incoming ?? [];
  const outgoing = result?.data?.outgoing ?? [];
  const blockedUsers = blocked.result?.data ?? [];
  const signedIn = userId != null;

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section className={`${arenaCard} min-w-0 p-6`}>
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-mint-foreground">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold">Foco em companhia</h2>
            <p className="text-sm text-[var(--enem-muted)]">
              Conexões com privacidade. A busca só encontra quem permitiu descoberta.
            </p>
          </div>
        </div>

        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            runSearch();
          }}
        >
          <label className="block">
            <span className="sr-only">Pesquisar usuários</span>
            <span className="relative block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value.toLowerCase())}
                disabled={!signedIn}
                placeholder={signedIn ? "Prefixo do handle" : "Entre para pesquisar"}
                className="enem-input enem-input-with-icon w-full disabled:bg-muted disabled:text-muted-foreground"
                aria-describedby="arena-friends-search-hint"
              />
            </span>
            <span
              id="arena-friends-search-hint"
              className="mt-2 block text-xs text-[var(--enem-muted)]"
            >
              {signedIn
                ? "3–20 caracteres: a-z, 0-9 e _. O resultado traz no máximo dez handles."
                : "A busca exige uma conta autenticada."}
            </span>
          </label>
          <button
            type="submit"
            className="enem-button enem-button-secondary mt-3"
            disabled={!signedIn || searching}
          >
            {searching ? "Buscando..." : "Buscar"}
          </button>
        </form>

        {feedback && (
          <p
            role={feedbackError ? "alert" : "status"}
            className="mt-3 text-sm text-[var(--enem-muted)]"
          >
            {feedback}
          </p>
        )}

        {confirmBlock && (
          <div className="enem-notice mt-4 p-4 text-sm">
            <p className="font-semibold">Bloquear @{confirmBlock.displayName}?</p>
            <p className="mt-1 text-[var(--enem-muted)]">
              A amizade será removida e os duelos abertos serão cancelados.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="enem-button"
                disabled={pendingId === confirmBlock.id}
                onClick={() =>
                  void mutate(confirmBlock.id, () => arenaService.blockUser(confirmBlock.id))
                }
              >
                Confirmar bloqueio
              </button>
              <button
                type="button"
                className="enem-button enem-button-secondary"
                onClick={() => setConfirmBlock(null)}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {results && (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
            {results.length === 0 ? (
              <li className="px-4 py-3 text-sm text-[var(--enem-muted)]">
                Nenhum handle encontrado.
              </li>
            ) : (
              results.map((person) => (
                <li
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="text-sm font-semibold">@{person.displayName}</span>
                  <span className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="enem-button"
                      disabled={pendingId === person.id}
                      onClick={() =>
                        void mutate(person.id, () => arenaService.inviteFriend(person.id))
                      }
                    >
                      {pendingId === person.id ? "Enviando..." : "Convidar"}
                    </button>
                    <button
                      type="button"
                      className="enem-button enem-button-secondary"
                      onClick={() => setConfirmBlock(person)}
                    >
                      Bloquear
                    </button>
                  </span>
                </li>
              ))
            )}
          </ul>
        )}

        {friends.length === 0 ? (
          <ArenaEmptyState
            icon={UserPlus}
            title="Nenhum amigo por enquanto"
            description="Convites aceitos aparecem aqui. Não há uma lista de exemplo."
          />
        ) : (
          <ul className="mt-6 divide-y divide-border rounded-xl border border-border">
            {friends.map((friend) => (
              <li
                key={friend.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <span className="flex min-w-0 items-center gap-3 text-sm font-semibold">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                    {friend.user.displayName.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 break-words">@{friend.user.displayName}</span>
                </span>
                {confirmRemove === friend.user.id ? (
                  <span className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="enem-button"
                      disabled={pendingId === friend.user.id}
                      onClick={() =>
                        void mutate(friend.user.id, () => arenaService.removeFriend(friend.user.id))
                      }
                    >
                      {pendingId === friend.user.id ? "Removendo..." : "Confirmar remoção"}
                    </button>
                    <button
                      type="button"
                      className="enem-button enem-button-secondary"
                      onClick={() => setConfirmRemove(null)}
                    >
                      Cancelar
                    </button>
                  </span>
                ) : (
                  <span className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="enem-button enem-button-secondary"
                      onClick={() => setConfirmRemove(friend.user.id)}
                    >
                      Remover
                    </button>
                    <button
                      type="button"
                      className="enem-button enem-button-secondary"
                      onClick={() => setConfirmBlock(friend.user)}
                    >
                      Bloquear
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="min-w-0 space-y-5">
        <section className={`${arenaCard} p-6`}>
          <h2 className="font-display text-lg font-semibold">Solicitações recebidas</h2>
          {incoming.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--enem-muted)]">
              Nenhuma solicitação por enquanto.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {incoming.map((item) => (
                <li key={item.id} className="rounded-xl border border-border p-3 text-sm">
                  <p className="font-semibold">@{item.user.displayName}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="enem-button"
                      disabled={pendingId === item.user.id}
                      onClick={() =>
                        void mutate(item.user.id, () =>
                          arenaService.respondFriendRequest(item.user.id, "accept"),
                        )
                      }
                    >
                      {pendingId === item.user.id ? "Aguarde..." : "Aceitar"}
                    </button>
                    <button
                      type="button"
                      className="enem-button enem-button-secondary"
                      disabled={pendingId === item.user.id}
                      onClick={() =>
                        void mutate(item.user.id, () =>
                          arenaService.respondFriendRequest(item.user.id, "decline"),
                        )
                      }
                    >
                      Recusar
                    </button>
                    <button
                      type="button"
                      className="enem-button enem-button-secondary"
                      onClick={() => setConfirmBlock(item.user)}
                    >
                      Bloquear
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${arenaCard} p-6`}>
          <h2 className="font-display text-lg font-semibold">Solicitações enviadas</h2>
          {outgoing.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--enem-muted)]">Nenhum convite pendente.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {outgoing.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
                >
                  <span className="font-semibold">@{item.user.displayName}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <StatusBadge>Pendente</StatusBadge>
                    <button
                      type="button"
                      className="enem-button enem-button-secondary"
                      onClick={() => setConfirmBlock(item.user)}
                    >
                      Bloquear
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${arenaCard} p-6`}>
          <h2 className="font-display text-lg font-semibold">Participantes bloqueados</h2>
          {blockedUsers.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--enem-muted)]">Ninguém bloqueado.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {blockedUsers.map((person) => (
                <li
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
                >
                  <span>@{person.displayName}</span>
                  <button
                    type="button"
                    className="enem-button enem-button-secondary"
                    disabled={pendingId === person.id}
                    onClick={() =>
                      void mutate(person.id, () => arenaService.unblockUser(person.id))
                    }
                  >
                    Desbloquear
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${arenaCard} p-5`}>
          <p className="text-sm leading-6 text-[var(--enem-muted)]">
            Privacidade: perfis só entram em listas de amigos e rankings sociais com consentimento
            explícito. Visitantes não participam da Arena social.
          </p>
        </section>
      </div>
    </div>
  );
}
