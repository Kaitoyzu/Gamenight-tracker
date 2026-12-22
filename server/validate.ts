// Input validation for API payloads. Pure, no I/O, unit-tested.
import { isValidScore, MAX_SCORE, MAX_TEXT_LENGTH, MIN_SCORE } from '../src/domain/limits';
import type { BoardGame, GamePlayed, Night, Player, Snapshot } from '../src/domain/types';

export class ValidationError extends Error {}

type Obj = Record<string, unknown>;
const obj = (v: unknown, what: string): Obj => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new ValidationError(`${what} must be an object`);
  return v as Obj;
};
const str = (o: Obj, k: string, opts: { optional?: boolean; max?: number } = {}): string | undefined => {
  const v = o[k];
  if (v === undefined || v === null) {
    if (opts.optional) return undefined;
    throw new ValidationError(`${k} is required`);
  }
  if (typeof v !== 'string') throw new ValidationError(`${k} must be a string`);
  if (v.length > (opts.max ?? MAX_TEXT_LENGTH)) throw new ValidationError(`${k} is too long`);
  return v;
};
/** Checks an id taken from a URL path, e.g. for DELETE. */
export function parseId(v: string): string {
  return id({ id: v });
}

const id = (o: Obj, k = 'id'): string => {
  const v = str(o, k, { max: 100 })!;
  if (!v) throw new ValidationError(`${k} must not be empty`);
  return v;
};
const time = (o: Obj, k: string, optional = false): number | undefined => {
  const v = o[k];
  if (v === undefined || v === null) {
    if (optional) return undefined;
    throw new ValidationError(`${k} is required`);
  }
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) throw new ValidationError(`${k} must be epoch milliseconds`);
  return v;
};

export function parsePlayer(v: unknown): Player {
  const o = obj(v, 'player');
  const avatarUrl = str(o, 'avatarUrl', { optional: true, max: 2000 });
  return { id: id(o), name: str(o, 'name')!, ...(avatarUrl !== undefined && { avatarUrl }) };
}

export function parseBoardGame(v: unknown): BoardGame {
  const o = obj(v, 'board game');
  return { id: id(o), name: str(o, 'name')! };
}

export function parseNight(v: unknown): Night {
  const o = obj(v, 'night');
  if (!Array.isArray(o.playerIds)) throw new ValidationError('playerIds must be an array');
  const playerIds = o.playerIds.map((playerId) => id({ playerId }, 'playerId'));
  if (new Set(playerIds).size !== playerIds.length) throw new ValidationError('playerIds must be unique');
  const pool = o.gamePoolIds ?? []; // absent in data from before the game pool
  if (!Array.isArray(pool)) throw new ValidationError('gamePoolIds must be an array');
  const gamePoolIds = pool.map((boardGameId) => id({ boardGameId }, 'boardGameId'));
  if (new Set(gamePoolIds).size !== gamePoolIds.length) throw new ValidationError('gamePoolIds must be unique');
  const endedAt = time(o, 'endedAt', true);
  return {
    id: id(o),
    name: str(o, 'name', { optional: true }) ?? '',
    location: str(o, 'location', { optional: true }) ?? '',
    date: time(o, 'date')!,
    ...(endedAt !== undefined && { endedAt }),
    playerIds,
    gamePoolIds,
  };
}

export function parseGame(v: unknown): GamePlayed {
  const o = obj(v, 'game');
  const s = obj(o.scores, 'scores');
  const scores: Record<string, number> = {};
  for (const [pid, pts] of Object.entries(s)) {
    if (!isValidScore(pts)) {
      throw new ValidationError(`score for ${pid} must be a whole number from ${MIN_SCORE} to ${MAX_SCORE}`);
    }
    scores[pid] = pts;
  }
  return { id: id(o), nightId: id(o, 'nightId'), boardGameId: id(o, 'boardGameId'), playedAt: time(o, 'playedAt')!, scores };
}

/** Accepts a Snapshot or the legacy localStorage wrapper `{ version, data }`. Missing lists are empty. */
export function parseSnapshot(v: unknown): Snapshot {
  let o = obj(v, 'snapshot');
  if ('data' in o && 'version' in o) o = obj(o.data, 'data');
  const list = <T>(k: string, parse: (x: unknown) => T): T[] => {
    const l = o[k] ?? [];
    if (!Array.isArray(l)) throw new ValidationError(`${k} must be an array`);
    return l.map(parse);
  };
  return {
    players: list('players', parsePlayer),
    boardGames: list('boardGames', parseBoardGame),
    nights: list('nights', parseNight),
    games: list('games', parseGame),
  };
}
