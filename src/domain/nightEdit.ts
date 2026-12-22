import type { GamePlayed, Night } from './types';

/** Players among `playerIds` that have at least one score entry in `games` (also a 0). */
export function playersWithScores(playerIds: string[], games: GamePlayed[]): string[] {
  return playerIds.filter((id) => games.some((g) => id in g.scores));
}

/** Returns the games with the player's score entries dropped. Unchanged games keep their identity. */
export function removePlayerFromGames(games: GamePlayed[], playerId: string): GamePlayed[] {
  return games.map((g) => {
    if (!(playerId in g.scores)) return g;
    const { [playerId]: _removed, ...scores } = g.scores;
    return { ...g, scores };
  });
}

/** Returns the games with a 0 score added for the player where they have none yet. */
export function addPlayerToGames(games: GamePlayed[], playerId: string): GamePlayed[] {
  return games.map((g) => (playerId in g.scores ? g : { ...g, scores: { ...g.scores, [playerId]: 0 } }));
}

export interface PlayerChange {
  added: string[];
  removed: string[];
}

export function diffPlayers(before: string[], after: string[]): PlayerChange {
  return {
    added: after.filter((id) => !before.includes(id)),
    removed: before.filter((id) => !after.includes(id)),
  };
}

/**
 * Applies a new player list to a night's games: removed players lose their scores,
 * added players get 0 points in every existing game. Only changed games are returned.
 */
export function applyPlayerChange(games: GamePlayed[], before: string[], after: string[]): GamePlayed[] {
  const { added, removed } = diffPlayers(before, after);
  let next = games;
  for (const id of removed) next = removePlayerFromGames(next, id);
  for (const id of added) next = addPlayerToGames(next, id);
  return next.filter((g, i) => g !== games[i]);
}

/**
 * The night in progress, if any; `except` leaves one night out (the one being reopened).
 * Only one night may be in progress at a time: starting or reopening another one is blocked.
 */
export function runningNight(nights: Night[], except?: string): Night | undefined {
  return nights.find((n) => !n.endedAt && n.id !== except);
}

/**
 * Results can be added, edited or deleted only while their night is in progress (running or
 * reopened). A finished night keeps its results; to fix one, reopen the night first.
 */
export function canEditResults(night: Night): boolean {
  return !night.endedAt;
}

/** Clears `endedAt` so games can be added again. */
export function reopen(night: Night): Night {
  const { endedAt: _endedAt, ...rest } = night;
  return rest;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day of a timestamp as `YYYY-MM-DD` (the value format of `<input type="date">`). */
export function toDayString(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Moves a timestamp to another local calendar day, keeping its time of day. Invalid input returns `ts`. */
export function withDay(ts: number, day: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return ts;
  const d = new Date(ts);
  d.setFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? ts : d.getTime();
}
