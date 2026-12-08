// Pure rules for the wheel of fortune. The winner is picked first; the animation only has to
// land on it. Random numbers are passed in, so there are no browser APIs here.

/** Returns one uniformly distributed unsigned 32-bit integer. */
export type RandomUint32 = () => number;

/** Fair index in [0, count). Rejects the top remainder of the range to avoid modulo bias. */
export function pickIndex(count: number, random: RandomUint32): number {
  if (!Number.isInteger(count) || count < 1) throw new RangeError(`Cannot pick from ${count} segments`);
  const limit = 2 ** 32 - (2 ** 32 % count);
  let value = random();
  while (value >= limit) value = random();
  return value % count;
}

/**
 * New clockwise rotation in degrees that brings the middle of segment `index` under a pointer
 * at the top. Segment 0 starts at the top and segments run clockwise. Always turns forward by
 * at least `turns` full turns from `current`.
 */
export function landingRotation(current: number, index: number, count: number, turns: number): number {
  const target = 360 - ((index + 0.5) * 360) / count;
  const forward = (((target - current) % 360) + 360) % 360;
  return current + turns * 360 + forward;
}
