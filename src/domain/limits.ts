// Input limits shared by the forms and the server's validation (server/validate.ts), so that
// anything the forms let through is also accepted by the server.

/** Longest name, location or game name, in characters. */
export const MAX_TEXT_LENGTH = 500;

/** Largest absolute score per player and game. Postgres stores points as a 32-bit integer. */
export const MAX_SCORE = 1_000_000_000;

/** Turns typed score text into a whole number within ±MAX_SCORE. Anything unreadable is 0. */
export function parseScore(text: string): number {
  const n = parseInt(text, 10);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-MAX_SCORE, Math.min(MAX_SCORE, n));
}
