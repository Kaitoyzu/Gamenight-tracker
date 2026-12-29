import { nightWinners, rankPlayers } from './scoring';
import type { GamePlayed, Night, Snapshot } from './types';

/** How many finished nights the history shows before "Show all". */
export const COMPACT_HISTORY = 10;

export interface HistoryEntry {
  night: Night;
  players: number;
  games: number;
  /** Names of the winners, several on a tie. Empty while the night runs and for a night without games. */
  winners: string[];
}

/** All nights for the history: running ones first, then the newest first. */
export function nightHistory({ nights, players, games }: Pick<Snapshot, 'nights' | 'players' | 'games'>): HistoryEntry[] {
  const playerById = new Map(players.map((p) => [p.id, p]));
  const gamesByNight = new Map<string, GamePlayed[]>();
  for (const g of games) gamesByNight.set(g.nightId, [...(gamesByNight.get(g.nightId) ?? []), g]);

  return [...nights]
    .sort((a, b) => Number(!!a.endedAt) - Number(!!b.endedAt) || b.date - a.date)
    .map((night) => {
      const played = gamesByNight.get(night.id) ?? [];
      const atTable = night.playerIds.flatMap((id) => playerById.get(id) ?? []);
      const decided = !!night.endedAt && played.length > 0;
      return {
        night,
        players: night.playerIds.length,
        games: played.length,
        winners: decided ? nightWinners(rankPlayers(atTable, played)).map((w) => w.player.name) : [],
      };
    });
}

/** Running nights plus the newest finished ones; the rest waits behind "Show all". */
export function compactHistory(entries: HistoryEntry[]): HistoryEntry[] {
  const running = entries.filter((e) => !e.night.endedAt).length;
  return entries.slice(0, running + COMPACT_HISTORY);
}
