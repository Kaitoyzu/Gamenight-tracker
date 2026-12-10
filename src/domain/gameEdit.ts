import type { BoardGame, GamePlayed } from './types';

const key = (name: string) => name.trim().toLowerCase();

/**
 * The known board game a typed name refers to (case-insensitive), or undefined if it has to be
 * created. `currentId` wins when its name still matches, so saving an untouched name never moves a
 * result to another board game that happens to share it.
 */
export function findBoardGame(boardGames: BoardGame[], name: string, currentId?: string): BoardGame | undefined {
  const matches = boardGames.filter((b) => key(b.name) === key(name));
  return matches.find((b) => b.id === currentId) ?? matches[0];
}

/** A corrected result. Id, night and play time stay, so it keeps its place in the night. */
export function editGame(game: GamePlayed, boardGameId: string, scores: Record<string, number>): GamePlayed {
  return { ...game, boardGameId, scores };
}
