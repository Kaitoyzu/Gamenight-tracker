// Domain model. Normalized on purpose so it maps 1:1 to Postgres tables later
// (see server/migrations/). No React or browser APIs in src/domain.

export interface Player {
  id: string;
  name: string;
  avatarUrl?: string; // future: profile pic
}

export interface BoardGame {
  id: string;
  name: string; // v1 has no scoring types
}

export interface Night {
  id: string;
  name: string;
  location: string;
  date: number; // epoch ms, when the night started
  endedAt?: number; // set when the night is finished
  playerIds: string[];
  gamePoolIds: string[]; // board game ids that could be played this night
}

export interface GamePlayed {
  id: string;
  nightId: string;
  boardGameId: string;
  playedAt: number;
  scores: Record<string, number>; // playerId -> points (manual, v1)
}

export interface Snapshot {
  players: Player[];
  boardGames: BoardGame[];
  nights: Night[];
  games: GamePlayed[];
}

/** Fills fields that data stored by earlier versions does not have. */
export const withNightDefaults = (n: Night): Night => ({ ...n, gamePoolIds: n.gamePoolIds ?? [] });

export const emptySnapshot = (): Snapshot => ({ players: [], boardGames: [], nights: [], games: [] });
