import { useMemo } from 'react';
import { rankPlayers } from '@/domain/scoring';
import type { Player } from '@/domain/types';
import { useData } from './DataProvider';

/** Everything a night screen needs, derived from the snapshot. Undefined if the id is unknown. */
export function useNight(id?: string) {
  const { snapshot } = useData();
  return useMemo(() => {
    const night = snapshot.nights.find((n) => n.id === id);
    if (!night) return undefined;
    const players = night.playerIds
      .map((pid) => snapshot.players.find((p) => p.id === pid))
      .filter((p): p is Player => !!p);
    const games = snapshot.games.filter((g) => g.nightId === night.id).sort((a, b) => a.playedAt - b.playedAt);
    const names = Object.fromEntries(snapshot.boardGames.map((b) => [b.id, b.name]));
    return { night, players, games, names, ranked: rankPlayers(players, games) };
  }, [snapshot, id]);
}
