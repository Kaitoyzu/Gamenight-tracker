// Input limits shared by the forms and the server's validation (server/validate.ts), so that
// anything the forms let through is also accepted by the server.

/** Longest name, location or game name, in characters. */
export const MAX_TEXT_LENGTH = 500;

/** Lowest score per player and game: nobody gets negative points for a game. */
export const MIN_SCORE = 0;

/** Highest score per player and game. Postgres stores points as a 32-bit integer. */
export const MAX_SCORE = 1_000_000_000;

/** A whole number from MIN_SCORE to MAX_SCORE. The server accepts only such scores. */
export function isValidScore(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= MIN_SCORE && v <= MAX_SCORE;
}

/** Turns typed score text into a whole number within MIN_SCORE..MAX_SCORE. Anything unreadable is 0. */
export function parseScore(text: string): number {
  const n = parseInt(text, 10);
  if (!Number.isFinite(n)) return 0;
  return Math.max(MIN_SCORE, Math.min(MAX_SCORE, n));
}
