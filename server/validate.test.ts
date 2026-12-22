import { describe, expect, it } from 'vitest';
import { parseGame, parseNight, parseSnapshot, ValidationError } from './validate';

describe('validate', () => {
  it('accepts the legacy localStorage wrapper and fills missing lists', () => {
    const s = parseSnapshot({ version: 1, data: { players: [{ id: 'abc', name: 'Anna' }] } });
    expect(s).toEqual({ players: [{ id: 'abc', name: 'Anna' }], boardGames: [], nights: [], games: [] });
  });

  it('keeps optional fields only when present', () => {
    expect(parseNight({ id: 'n', date: 5, playerIds: ['a'] })).toEqual({ id: 'n', name: '', location: '', date: 5, playerIds: ['a'], gamePoolIds: [] });
    expect(parseNight({ id: 'n', name: 'x', location: 'y', date: 5, endedAt: 9, playerIds: [] }).endedAt).toBe(9);
  });

  it('validates the game pool', () => {
    const n = { id: 'n', date: 1, playerIds: [] };
    expect(parseNight({ ...n, gamePoolIds: ['b', 'a'] }).gamePoolIds).toEqual(['b', 'a']);
    expect(() => parseNight({ ...n, gamePoolIds: 'a' })).toThrow(ValidationError);
    expect(() => parseNight({ ...n, gamePoolIds: ['a', 'a'] })).toThrow(ValidationError);
    expect(() => parseNight({ ...n, gamePoolIds: [''] })).toThrow(ValidationError);
  });

  it('rejects bad scores and duplicate players', () => {
    const g = { id: 'g', nightId: 'n', boardGameId: 'b', playedAt: 1 };
    expect(() => parseGame({ ...g, scores: { a: 1.5 } })).toThrow(ValidationError);
    expect(() => parseGame({ ...g, scores: { a: '3' } })).toThrow(ValidationError);
    expect(() => parseGame({ ...g, scores: { a: -2 } })).toThrow(ValidationError);
    expect(parseGame({ ...g, scores: { a: 0, b: 7 } }).scores).toEqual({ a: 0, b: 7 });
    expect(() => parseNight({ id: 'n', date: 1, playerIds: ['a', 'a'] })).toThrow(ValidationError);
  });
});
