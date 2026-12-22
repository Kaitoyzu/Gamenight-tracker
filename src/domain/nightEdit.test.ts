import { describe, expect, it } from 'vitest';
import {
  canEditResults, runningNight,
  addPlayerToGames, applyPlayerChange, diffPlayers, playersWithScores, removePlayerFromGames, reopen, withDay,
  formatDay, normalizeDay, parseDay,
} from './nightEdit';
import { nightWinners, rankPlayers } from './scoring';
import type { GamePlayed, Player } from './types';

const game = (id: string, scores: Record<string, number>): GamePlayed => ({
  id, nightId: 'n', boardGameId: 'bg', playedAt: 0, scores,
});

describe('night editing', () => {
  it('finds players that have scores', () => {
    const games = [game('g1', { a: 3, b: 0 })];
    expect(playersWithScores(['a', 'b', 'c'], games)).toEqual(['a', 'b']);
    expect(playersWithScores(['a'], [])).toEqual([]);
  });

  it('removes a player from all games without touching others', () => {
    const untouched = game('g2', { b: 1 });
    const out = removePlayerFromGames([game('g1', { a: 3, b: 5 }), untouched], 'a');
    expect(out[0].scores).toEqual({ b: 5 });
    expect(out[1]).toBe(untouched);
  });

  it('adds a player with 0 points to existing games', () => {
    const out = addPlayerToGames([game('g1', { a: 3 }), game('g2', { a: 1, c: 4 })], 'c');
    expect(out.map((g) => g.scores)).toEqual([{ a: 3, c: 0 }, { a: 1, c: 4 }]);
  });

  it('diffs player lists', () => {
    expect(diffPlayers(['a', 'b'], ['b', 'c'])).toEqual({ added: ['c'], removed: ['a'] });
  });

  it('returns only changed games and recalculates the winner', () => {
    const games = [game('g1', { a: 10, b: 2 }), game('g2', { a: 1, b: 3 })];
    const changed = applyPlayerChange(games, ['a', 'b'], ['b', 'c']);
    expect(changed.map((g) => [g.id, g.scores])).toEqual([['g1', { b: 2, c: 0 }], ['g2', { b: 3, c: 0 }]]);

    const players: Player[] = [{ id: 'b', name: 'Ben' }, { id: 'c', name: 'Cleo' }];
    expect(nightWinners(rankPlayers(players, changed)).map((w) => w.player.id)).toEqual(['b']);
  });

  it('returns nothing when the player list did not change', () => {
    expect(applyPlayerChange([game('g1', { a: 1 })], ['a'], ['a'])).toEqual([]);
  });

  it('reopens a finished night', () => {
    const n = reopen({ id: 'n', name: '', location: '', date: 1, endedAt: 2, playerIds: [], gamePoolIds: [] });
    expect(n).toEqual({ id: 'n', name: '', location: '', date: 1, playerIds: [], gamePoolIds: [] });
    expect('endedAt' in n).toBe(false);
  });

  it('changes the day but keeps the time of day', () => {
    const ts = new Date(2026, 2, 14, 19, 30).getTime();
    const moved = new Date(withDay(ts, '31.12.2025'));
    expect([moved.getFullYear(), moved.getMonth(), moved.getDate(), moved.getHours(), moved.getMinutes()]).toEqual([2025, 11, 31, 19, 30]);
    expect(withDay(ts, '')).toBe(ts);
    expect(withDay(ts, 'nonsense')).toBe(ts);
    expect(withDay(ts, '2025-12-31')).toBe(ts);
    expect(withDay(ts, '31.02.2026')).toBe(ts);
  });
});

describe('dates as DD.MM.YYYY', () => {
  it('formats a timestamp with leading zeros and no weekday', () => {
    expect(formatDay(new Date(2026, 11, 9, 23, 59).getTime())).toBe('09.12.2026');
    expect(formatDay(new Date(2026, 0, 31).getTime())).toBe('31.01.2026');
  });

  it('reads typed days, with or without leading zeros', () => {
    expect(parseDay('09.12.2026')).toEqual({ year: 2026, month: 12, day: 9 });
    expect(parseDay(' 9.1.2026 ')).toEqual({ year: 2026, month: 1, day: 9 });
    expect(parseDay('29.02.2028')).toEqual({ year: 2028, month: 2, day: 29 });
  });

  it('refuses other formats and days that do not exist', () => {
    for (const text of ['', '2026-12-09', '12/09/2026', '09.12.26', '9.12', '31.02.2026', '29.02.2026', '00.12.2026', '09.13.2026']) {
      expect(parseDay(text)).toBeUndefined();
    }
  });

  it('pads typed days and leaves unreadable text alone', () => {
    expect(normalizeDay('9.1.2026')).toBe('09.01.2026');
    expect(normalizeDay('09.12.2026')).toBe('09.12.2026');
    expect(normalizeDay('9.12.')).toBe('9.12.');
  });
});

describe('runningNight', () => {
  const night = (id: string, endedAt?: number) => ({ id, name: '', location: '', date: 1, playerIds: [], gamePoolIds: [], ...(endedAt && { endedAt }) });

  it('finds the night in progress', () => {
    expect(runningNight([night('a', 5), night('b')])?.id).toBe('b');
    expect(runningNight([night('a', 5)])).toBeUndefined();
  });

  it('can leave out the night that is about to be reopened', () => {
    expect(runningNight([night('a', 5), night('b')], 'b')).toBeUndefined();
    expect(runningNight([night('a', 5), night('b')], 'a')?.id).toBe('b');
  });
});

describe('canEditResults', () => {
  const night = { id: 'n', name: '', location: '', date: 1, playerIds: [], gamePoolIds: [] };

  it('allows changing results while the night runs', () => {
    expect(canEditResults(night)).toBe(true);
  });

  it('keeps the results of a finished night', () => {
    expect(canEditResults({ ...night, endedAt: 2 })).toBe(false);
  });

  it('allows changing results again once the night is reopened', () => {
    expect(canEditResults(reopen({ ...night, endedAt: 2 }))).toBe(true);
  });
});
