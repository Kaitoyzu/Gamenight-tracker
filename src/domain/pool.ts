// Rules for a night's game pool (the candidate games). `games` is always the games of that night.
import type { BoardGame, GamePlayed } from './types';

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export interface PoolEntry {
  boardGameId: string;
  played: boolean;
}

/** The pool in its own order, each entry marked as played or not. */
export function poolStatus(poolIds: string[], games: GamePlayed[]): PoolEntry[] {
  const played = new Set(games.map((g) => g.boardGameId));
  return poolIds.map((boardGameId) => ({ boardGameId, played: played.has(boardGameId) }));
}

/**
 * Pool entries whose board game is known. A pool can point at a game that is missing, e.g. after
 * old data was imported or a rejected save was discarded; such entries cannot be picked or played.
 */
export function knownPoolIds(poolIds: string[], boardGames: BoardGame[]): string[] {
  const known = new Set(boardGames.map((b) => b.id));
  return poolIds.filter((id) => known.has(id));
}

/**
 * Whether a pool entry may be removed: not if it was played that night, so the pool keeps what
 * was played. Entries whose board game is missing can always go, so broken entries can be cleaned up.
 */
export function canRemoveFromPool(boardGameId: string, games: GamePlayed[], boardGames: BoardGame[]): boolean {
  const known = boardGames.some((b) => b.id === boardGameId);
  return !known || !games.some((g) => g.boardGameId === boardGameId);
}

/** Pool games not played yet. */
export function remainingGames(poolIds: string[], games: GamePlayed[]): string[] {
  return poolStatus(poolIds, games).filter((e) => !e.played).map((e) => e.boardGameId);
}

/** Pool entries with the not-yet-played ones first, otherwise in pool order. */
export function quickPicks(poolIds: string[], games: GamePlayed[]): PoolEntry[] {
  return poolStatus(poolIds, games).sort((a, b) => Number(a.played) - Number(b.played));
}

/** All known game names for autocomplete: pool games first (see quickPicks), then the rest. */
export function suggestedNames(poolIds: string[], boardGames: BoardGame[], games: GamePlayed[]): string[] {
  const byId = new Map(boardGames.map((b) => [b.id, b.name]));
  const pool = quickPicks(poolIds, games).flatMap((e) => byId.get(e.boardGameId) ?? []);
  const all = [...pool, ...boardGames.map((b) => b.name)];
  return all.filter((name, i) => all.findIndex((x) => sameName(x, name)) === i);
}

/**
 * Turns typed names into board game ids, reusing known games (case-insensitive) and
 * creating the others. Blank and repeated names are dropped.
 */
export function resolveBoardGames(known: BoardGame[], names: string[], makeId: () => string) {
  const created: BoardGame[] = [];
  const ids: string[] = [];
  for (const name of names) {
    if (!name.trim()) continue;
    let game = [...known, ...created].find((b) => sameName(b.name, name));
    if (!game) {
      game = { id: makeId(), name: name.trim() };
      created.push(game);
    }
    if (!ids.includes(game.id)) ids.push(game.id);
  }
  return { ids, created };
}
