import { describe, expect, it } from 'vitest';
import { isValidScore, MAX_SCORE, parseScore } from './limits';

describe('parseScore', () => {
  it('reads whole numbers and treats anything else as 0', () => {
    expect(parseScore('12')).toBe(12);
    expect(parseScore('0')).toBe(0);
    expect(parseScore('7.9')).toBe(7);
    expect(parseScore('')).toBe(0);
    expect(parseScore('-')).toBe(0);
  });

  it('never gives negative points', () => {
    expect(parseScore('-3')).toBe(0);
    expect(parseScore('-99999999999')).toBe(0);
  });

  it('caps scores at the limit the server accepts', () => {
    expect(parseScore('99999999999')).toBe(MAX_SCORE);
  });
});

describe('isValidScore', () => {
  it('accepts whole numbers from 0 to the limit', () => {
    expect(isValidScore(0)).toBe(true);
    expect(isValidScore(12)).toBe(true);
    expect(isValidScore(MAX_SCORE)).toBe(true);
  });

  it('rejects negative, too large, fractional and non-numeric scores', () => {
    expect(isValidScore(-1)).toBe(false);
    expect(isValidScore(MAX_SCORE + 1)).toBe(false);
    expect(isValidScore(1.5)).toBe(false);
    expect(isValidScore('3')).toBe(false);
    expect(isValidScore(Number.NaN)).toBe(false);
  });
});
