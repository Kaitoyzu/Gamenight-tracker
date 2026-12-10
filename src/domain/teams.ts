// Pure rules for random teams. Teams are only shown, never stored or scored.

import { pickIndex, type RandomUint32 } from './wheel';

/**
 * Most teams for this many players. At least one team has two players: an all-singles split
 * (1-1-1-…) is everyone for themselves, not teams. So teams need at least 3 players.
 */
export const maxTeams = (playerCount: number) => playerCount - 1;

/** Team sizes for an even split; the first teams take the extra players (5 in 2 -> 3, 2). */
export function teamSizes(playerCount: number, teamCount: number): number[] {
  if (!Number.isInteger(teamCount) || teamCount < 2 || teamCount > maxTeams(playerCount)) {
    throw new RangeError(`Cannot split ${playerCount} players into ${teamCount} teams`);
  }
  return Array.from({ length: teamCount }, (_, i) => Math.floor(playerCount / teamCount) + (i < playerCount % teamCount ? 1 : 0));
}

/** A shuffled copy (Fisher-Yates). The input is not changed. */
export function shuffle<T>(items: readonly T[], rng: RandomUint32): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = pickIndex(i + 1, rng);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** Shuffles the players and splits them into teams whose sizes differ by at most 1. */
export function assignTeams<T>(players: readonly T[], teamCount: number, rng: RandomUint32): T[][] {
  const sizes = teamSizes(players.length, teamCount);
  const shuffled = shuffle(players, rng);
  return sizes.map((size) => shuffled.splice(0, size));
}

/** The order for revealing teams one player at a time: one to each team in turn. */
export function revealOrder<T>(teams: readonly T[][]): T[] {
  const rounds = Math.max(0, ...teams.map((t) => t.length));
  return Array.from({ length: rounds }, (_, i) => teams.filter((t) => i < t.length).map((t) => t[i])).flat();
}
