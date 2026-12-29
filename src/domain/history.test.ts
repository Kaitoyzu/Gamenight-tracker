import { describe, expect, it } from 'vitest';
import { compactHistory, nightHistory } from './history';
import type { GamePlayed, Night, Player } from './types';

const players: Player[] = [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Ben' }];
const night = (id: string, date: number, over: Partial<Night> = {}): Night =>
  ({ id, name: '', location: '', date, endedAt: date + 1, playerIds: ['a', 'b'], gamePoolIds: [], ...over });
const game = (nightId: string, a: number, b: number): GamePlayed =>
  ({ id: `${nightId}-${a}-${b}`, nightId, boardGameId: 'g', playedAt: 0, scores: { a, b } });

describe('nightHistory', () => {
  it('lists the running night first, then the newest first', () => {
    const nights = [night('old', 1), night('running', 2, { endedAt: undefined }), night('new', 3)];
    expect(nightHistory({ nights, players, games: [] }).map((e) => e.night.id)).toEqual(['running', 'new', 'old']);
  });
  it('counts players and games and names the winner over all games of the night', () => {
    const games = [game('n', 5, 1), game('n', 0, 3), game('other', 0, 9)];
    expect(nightHistory({ nights: [night('n', 1)], players, games })[0]).toMatchObject({ players: 2, games: 2, winners: ['Anna'] });
  });
  it('names everybody who tied', () => {
    expect(nightHistory({ nights: [night('n', 1)], players, games: [game('n', 2, 2)] })[0].winners).toEqual(['Anna', 'Ben']);
  });
  it('has no winner without games', () => {
    expect(nightHistory({ nights: [night('n', 1)], players, games: [] })[0].winners).toEqual([]);
  });
  it('has no winner while the night runs', () => {
    const nights = [night('n', 1, { endedAt: undefined })];
    expect(nightHistory({ nights, players, games: [game('n', 5, 1)] })[0].winners).toEqual([]);
  });
});

describe('compactHistory', () => {
  const finished = Array.from({ length: 12 }, (_, i) => night(`n${i}`, i));
  it('keeps the 10 newest finished nights', () => {
    const shown = compactHistory(nightHistory({ nights: finished, players, games: [] }));
    expect(shown.map((e) => e.night.id)).toEqual(['n11', 'n10', 'n9', 'n8', 'n7', 'n6', 'n5', 'n4', 'n3', 'n2']);
  });
  it('shows a running night on top of the 10', () => {
    const shown = compactHistory(nightHistory({ nights: [...finished, night('running', 0, { endedAt: undefined })], players, games: [] }));
    expect(shown).toHaveLength(11);
    expect(shown[0].night.id).toBe('running');
  });
});
