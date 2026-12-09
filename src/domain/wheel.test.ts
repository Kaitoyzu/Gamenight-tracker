import { describe, expect, it } from 'vitest';
import { landingRotation, pickIndex } from './wheel';

const sequence = (...values: number[]) => () => values.shift()!;

describe('wheel', () => {
  it('maps a random number to a segment', () => {
    expect(pickIndex(4, sequence(0))).toBe(0);
    expect(pickIndex(4, sequence(7))).toBe(3);
  });

  it('draws again for numbers that would bias the result', () => {
    // 2^32 % 3 = 1, so only the very last value is rejected.
    expect(pickIndex(3, sequence(2 ** 32 - 1, 4))).toBe(1);
    expect(pickIndex(3, sequence(2 ** 32 - 2))).toBe(2);
  });

  it('rejects an empty wheel', () => {
    expect(() => pickIndex(0, sequence(1))).toThrow(RangeError);
  });

  it('lands the chosen segment under the pointer, always turning forward', () => {
    for (const count of [2, 3, 7, 24]) {
      for (const current of [0, 123.4, 3599]) {
        for (let index = 0; index < count; index++) {
          const next = landingRotation(current, index, count, 5);
          expect(next - current).toBeGreaterThanOrEqual(5 * 360);
          expect(next - current).toBeLessThan(6 * 360);
          const underPointer = (360 - (next % 360)) % 360; // wheel angle now at the top
          expect(Math.floor(underPointer / (360 / count))).toBe(index);
        }
      }
    }
  });
});
