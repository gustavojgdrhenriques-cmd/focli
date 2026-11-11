import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { arenaService } from "./service";
import type { ArenaLeague, ArenaSeasonStandings } from "./contracts";
import type {
  ArenaLeaguesData,
  ArenaOverview,
  ArenaResult,
  ArenaUserSummary,
  Duel,
  FriendRelation,
  RankingBoard,
  RewardItem,
} from "./types";

type AsyncState<T> = {
  loading: boolean;
  result: ArenaResult<T> | null;
  reload: () => void;
};

type OverviewRequest = {
  userId: string | null;
  version: number;
  promise: Promise<ArenaResult<ArenaOverview>>;
};

const ArenaRefreshContext = createContext<{
  version: number;
  refresh: () => void;
  readOverview: typeof arenaService.getOverview;
}>({
  version: 0,
  refresh: () => {},
  readOverview: arenaService.getOverview,
});

export function ArenaRefreshProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const overview = useRef<OverviewRequest | null>(null);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);
  const readOverview = useCallback(
    (userId: string | null) => {
      const previous = overview.current;
      if (previous?.userId === userId && previous.version === version) return previous.promise;

      const promise = arenaService.getOverview(userId);
      overview.current = { userId, version, promise };
      return promise;
    },
    [version],
  );
  const value = useMemo(
    () => ({ version, refresh, readOverview }),
    [version, refresh, readOverview],
  );
  return createElement(ArenaRefreshContext.Provider, { value }, children);
}

export function useArenaRefresh() {
  return useContext(ArenaRefreshContext);
}

function useAsyncArena<T>(key: string, load: () => Promise<ArenaResult<T>>): AsyncState<T> {
  const { version, refresh } = useArenaRefresh();
  const [completed, setCompleted] = useState<{
    key: string;
    version: number;
    result: ArenaResult<T>;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void load()
      .then((result) => {
        if (!cancelled) setCompleted({ key, version, result });
      })
      .catch(() => {
        if (!cancelled) {
          setCompleted({
            key,
            version,
            result: {
              status: "error",
              message: "Não foi possível carregar esta área da Arena agora.",
              data: null,
            },
          });
        }
      });
    return () => {
      cancelled = true;
    };
    // load is intentionally omitted — callers recreate closures per key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const result = completed?.key === key && completed.version === version ? completed.result : null;
  return { loading: result === null, result, reload: refresh };
}

export function useArenaOverview(userId: string | null) {
  const { readOverview } = useArenaRefresh();
  return useAsyncArena<ArenaOverview>(`overview:${userId ?? "guest"}`, () => readOverview(userId));
}

export function useArenaRanking(userId: string | null, scope: RankingBoard["scope"]) {
  return useAsyncArena<RankingBoard>(`ranking:${scope}:${userId ?? "guest"}`, () =>
    arenaService.getRanking(userId, scope),
  );
}

export function useArenaSeasonStandings(
  userId: string | null,
  league: ArenaLeague | null = null,
  seasonId: string | null = null,
  page: { limit?: number; offset?: number } = {},
) {
  const limit = page.limit ?? 20;
  const offset = page.offset ?? 0;
  return useAsyncArena<ArenaSeasonStandings | null>(
    `season-standings:${seasonId ?? "current"}:${league ?? "own"}:${limit}:${offset}:${userId ?? "guest"}`,
    () => arenaService.getSeasonStandings(userId, { seasonId, league, limit, offset }),
  );
}

export function useArenaLeagues(userId: string | null) {
  return useAsyncArena<ArenaLeaguesData>(`leagues:${userId ?? "guest"}`, () =>
    arenaService.getLeagues(userId),
  );
}

export function useArenaFriends(userId: string | null) {
  return useAsyncArena<{
    friends: FriendRelation[];
    incoming: FriendRelation[];
    outgoing: FriendRelation[];
  }>(`friends:${userId ?? "guest"}`, () => arenaService.getFriends(userId));
}

export function useArenaBlockedUsers(userId: string | null) {
  return useAsyncArena<ArenaUserSummary[]>(`blocked:${userId ?? "guest"}`, () =>
    arenaService.getBlockedUsers(userId),
  );
}

export function useArenaDuels(userId: string | null) {
  return useAsyncArena<{
    active: Duel[];
    pending: Duel[];
    history: Duel[];
  }>(`duels:${userId ?? "guest"}`, () => arenaService.getDuels(userId));
}

export function useArenaRewards(userId: string | null) {
  return useAsyncArena<{ items: RewardItem[]; future: RewardItem[] }>(
    `rewards:${userId ?? "guest"}`,
    () => arenaService.getRewards(userId),
  );
}
