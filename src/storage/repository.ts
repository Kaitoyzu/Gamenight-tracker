import type { BoardGame, GamePlayed, Night, Player, Snapshot } from '@/domain/types';

/**
 * Persistence boundary. The UI only talks to this interface, so the
 * browser-only implementation can be replaced by a Postgres-backed API
 * (e.g. `ApiRepository`) without touching components. Keep it async.
 */
export interface Repository {
  load(): Promise<Snapshot>;
  savePlayer(player: Player): Promise<void>;
  saveBoardGame(game: BoardGame): Promise<void>;
  saveNight(night: Night): Promise<void>;
  saveGame(game: GamePlayed): Promise<void>;
  /** Removes the night and all its games (cascade). Players and board games stay. */
  deleteNight(nightId: string): Promise<void>;
  deleteGame(gameId: string): Promise<void>;
  exportJson(): Promise<string>;
}
