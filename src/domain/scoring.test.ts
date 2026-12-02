import { describe, expect, it } from 'vitest';
import { barPercent, nightWinners, rankPlayers } from './scoring';
import type { GamePlayed, Player } from './types';

const players: Player[] = [
  { id: 'a', name: 'Anna' },
  { id: 'b', name: 'Ben' },
];
const game = (scores: Record<string, number>): GamePlayed => ({
  id: 'g' + Math.random(),
  nightId: 'n',
  boardGameId: 'g',
  playedAt: 0,
  scores,
});

describe('scoring', () => {
  it('sums points across games and sorts descending', () => {
    const ranked = rankPlayers(players, [game({ a: 3, b: 5 }), game({ a: 4, b: -1 })]);
    expect(ranked.map((r) => [r.player.id, r.points])).toEqual([['a', 7], ['b', 4]]);
  });
  it('returns all tied winners', () => {
    const ranked = rankPlayers(players, [game({ a: 2, b: 2 })]);
    expect(nightWinners(ranked)).toHaveLength(2);
  });
  it('keeps a minimum bar length', () => {
    expect(barPercent(0, 10)).toBe(14);
    expect(barPercent(10, 10)).toBe(100);
  });
});
