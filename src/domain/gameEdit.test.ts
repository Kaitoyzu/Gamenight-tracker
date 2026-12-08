import { describe, expect, it } from 'vitest';
import { editGame, findBoardGame } from './gameEdit';
import { nightWinners, rankPlayers } from './scoring';
import type { GamePlayed, Player } from './types';

const players: Player[] = [
  { id: 'a', name: 'Anna' },
  { id: 'b', name: 'Ben' },
];
const game = (id: string, playedAt: number, scores: Record<string, number>): GamePlayed => ({
  id,
  nightId: 'n',
  boardGameId: 'catan',
  playedAt,
  scores,
});
const games = [game('g1', 1, { a: 10, b: 2 }), game('g2', 2, { a: 1, b: 5 })];
const standings = (list: GamePlayed[]) => rankPlayers(players, list).map((r) => [r.player.id, r.points]);
const winners = (list: GamePlayed[]) => nightWinners(rankPlayers(players, list)).map((r) => r.player.id);

describe('editing a result', () => {
  it('changes ranking and winner', () => {
    expect(winners(games)).toEqual(['a']);
    const next = games.map((g) => (g.id === 'g1' ? editGame(g, g.boardGameId, { a: 1, b: 2 }) : g));
    expect(standings(next)).toEqual([['b', 7], ['a', 2]]);
    expect(winners(next)).toEqual(['b']);
  });

  it('keeps id, night and play time', () => {
    expect(editGame(games[0], 'azul', { a: 0, b: 0 })).toEqual({ ...games[0], boardGameId: 'azul', scores: { a: 0, b: 0 } });
  });
});

describe('deleting a result', () => {
  it('changes ranking and winner', () => {
    const next = games.filter((g) => g.id !== 'g1');
    expect(standings(next)).toEqual([['b', 5], ['a', 1]]);
    expect(winners(next)).toEqual(['b']);
  });

  it('leaves everyone on 0 after the last one', () => {
    expect(standings([])).toEqual([['a', 0], ['b', 0]]);
  });
});

describe('findBoardGame', () => {
  const boardGames = [
    { id: '1', name: 'Catan' },
    { id: '2', name: 'catan' },
  ];

  it('matches by name ignoring case and spaces', () => {
    expect(findBoardGame(boardGames, ' CATAN ')?.id).toBe('1');
  });
  it('prefers the current board game', () => {
    expect(findBoardGame(boardGames, 'Catan', '2')?.id).toBe('2');
  });
  it('returns undefined for a new name, so nothing gets renamed', () => {
    expect(findBoardGame(boardGames, 'Azul', '1')).toBeUndefined();
  });
});
