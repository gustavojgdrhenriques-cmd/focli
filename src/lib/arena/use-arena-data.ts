import { useEffect, useState } from "react";
import { arenaService } from "./service";
import type {
  ArenaOverview,
  ArenaResult,
  Duel,
  FriendRelation,
  RankingBoard,
  RewardItem,
  SeasonInfo,
} from "./types";
import { LEAGUE_DEFINITIONS } from "./constants";

type AsyncState<T> = {
  loading: boolean;
  result: ArenaResult<T> | null;
};

function useAsyncArena<T>(key: string, load: () => Promise<ArenaResult<T>>): AsyncState<T> {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ArenaResult<T> | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setResult(null);
    void load()
      .then((next) => {
        if (!cancelled) setResult(next);
      })
      .catch(() => {
        if (!cancelled) {
          setResult({
            status: "error",
            message: "Não foi possível carregar esta área da Arena agora.",
            data: null,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // load is intentionally omitted — callers recreate closures per key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { loading, result };
}

export function useArenaOverview(userId: string | null) {
  return useAsyncArena<ArenaOverview>(`overview:${userId ?? "guest"}`, () =>
    arenaService.getOverview(userId),
  );
}

export function useArenaRanking(userId: string | null, scope: RankingBoard["scope"]) {
  return useAsyncArena<RankingBoard>(`ranking:${scope}:${userId ?? "guest"}`, () =>
    arenaService.getRanking(userId, scope),
  );
}

export function useArenaLeagues(userId: string | null) {
  return useAsyncArena<{
    leagues: typeof LEAGUE_DEFINITIONS;
    progress: ArenaOverview["progress"];
    season: SeasonInfo | null;
    history: SeasonInfo[];
  }>(`leagues:${userId ?? "guest"}`, () => arenaService.getLeagues(userId));
}

export function useArenaFriends(userId: string | null) {
  return useAsyncArena<{
    friends: FriendRelation[];
    incoming: FriendRelation[];
    outgoing: FriendRelation[];
  }>(`friends:${userId ?? "guest"}`, () => arenaService.getFriends(userId));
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
