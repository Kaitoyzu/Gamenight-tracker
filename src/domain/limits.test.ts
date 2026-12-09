import { describe, expect, it } from 'vitest';
import { MAX_SCORE, parseScore } from './limits';

describe('parseScore', () => {
  it('reads whole numbers and treats anything else as 0', () => {
    expect(parseScore('12')).toBe(12);
    expect(parseScore('-3')).toBe(-3);
    expect(parseScore('7.9')).toBe(7);
    expect(parseScore('')).toBe(0);
    expect(parseScore('-')).toBe(0);
  });

  it('caps scores at the limit the server accepts', () => {
    expect(parseScore('99999999999')).toBe(MAX_SCORE);
    expect(parseScore('-99999999999')).toBe(-MAX_SCORE);
  });
});
