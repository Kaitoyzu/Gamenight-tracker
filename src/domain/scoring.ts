import type { GamePlayed, Player } from './types';

export interface RankedPlayer {
  player: Player;
  points: number;
}

export function totalsFor(playerIds: string[], games: GamePlayed[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const id of playerIds) totals[id] = 0;
  for (const g of games) for (const id of playerIds) totals[id] += g.scores[id] ?? 0;
  return totals;
}

/** Highest points first. Ties keep the original player order. */
export function rankPlayers(players: Player[], games: GamePlayed[]): RankedPlayer[] {
  const totals = totalsFor(players.map((p) => p.id), games);
  return players
    .map((player) => ({ player, points: totals[player.id] }))
    .sort((a, b) => b.points - a.points);
}

/** v1 rule: most total points wins; ties produce several winners. */
export function nightWinners(ranked: RankedPlayer[]): RankedPlayer[] {
  if (!ranked.length) return [];
  return ranked.filter((r) => r.points === ranked[0].points);
}

/** Dog length in percent of the track; a minimum keeps 0/negative scores visible. */
export function barPercent(points: number, max: number, min = 14): number {
  return Math.max(min, Math.round((Math.max(0, points) / Math.max(1, max)) * 100));
}
