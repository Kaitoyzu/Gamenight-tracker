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
  /** Deletes a night together with its games (cascade). Players and board games are kept. No error if it does not exist. */
  deleteNight(id: string): Promise<void>;
  /** Deletes one game result. No error if it does not exist. */
  deleteGame(id: string): Promise<void>;
  exportJson(): Promise<string>;
}
