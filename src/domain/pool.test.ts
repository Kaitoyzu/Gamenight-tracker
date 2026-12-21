import { describe, expect, it } from 'vitest';
import { canRemoveFromPool, knownPoolIds, poolStatus, quickPicks, remainingGames, resolveBoardGames, suggestedNames } from './pool';
import type { GamePlayed } from './types';

const played = (boardGameId: string): GamePlayed => ({ id: `g-${boardGameId}`, nightId: 'n', boardGameId, playedAt: 1, scores: {} });
const boardGames = [{ id: 'a', name: 'Azul' }, { id: 'c', name: 'Catan' }, { id: 'u', name: 'Uno' }];

describe('game pool', () => {
  it('marks played games and keeps pool order', () => {
    expect(poolStatus(['c', 'a'], [played('c'), played('c')])).toEqual([
      { boardGameId: 'c', played: true },
      { boardGameId: 'a', played: false },
    ]);
  });

  it('lists the remaining games', () => {
    expect(remainingGames(['c', 'a', 'u'], [played('a')])).toEqual(['c', 'u']);
    expect(remainingGames(['a'], [played('a')])).toEqual([]);
    expect(remainingGames([], [played('a')])).toEqual([]);
  });

  it('puts unplayed pool games first', () => {
    expect(quickPicks(['c', 'a'], [played('c')]).map((e) => e.boardGameId)).toEqual(['a', 'c']);
  });

  it('suggests pool games before other known games, without duplicates', () => {
    const withDuplicate = [...boardGames, { id: 'u2', name: 'uno' }];
    expect(suggestedNames(['u', 'c'], withDuplicate, [played('u')])).toEqual(['Catan', 'Uno', 'Azul']);
    expect(suggestedNames([], boardGames, [])).toEqual(['Azul', 'Catan', 'Uno']);
  });

  it('reuses known games by name and creates new ones once', () => {
    let n = 0;
    const r = resolveBoardGames(boardGames, [' catan ', 'Root', 'root', '  ', 'Catan'], () => `new${++n}`);
    expect(r).toEqual({ ids: ['c', 'new1'], created: [{ id: 'new1', name: 'Root' }] });
  });
});

describe('knownPoolIds', () => {
  it('keeps only pool entries whose board game exists, in pool order', () => {
    const boardGames = [{ id: 'b2', name: 'Azul' }, { id: 'b1', name: 'Catan' }];
    expect(knownPoolIds(['b1', 'gone', 'b2'], boardGames)).toEqual(['b1', 'b2']);
    expect(knownPoolIds(['gone'], boardGames)).toEqual([]);
  });
});

describe('canRemoveFromPool', () => {
  it('keeps games that were played this night', () => {
    expect(canRemoveFromPool('c', [played('c')], boardGames)).toBe(false);
  });

  it('allows removing games not played yet', () => {
    expect(canRemoveFromPool('a', [played('c')], boardGames)).toBe(true);
    expect(canRemoveFromPool('a', [], boardGames)).toBe(true);
  });

  it('always allows removing entries whose board game is missing', () => {
    expect(canRemoveFromPool('gone', [played('gone')], boardGames)).toBe(true);
    expect(canRemoveFromPool('gone', [], boardGames)).toBe(true);
  });
});
