import { describe, expect, it } from 'vitest';
import { assignTeams, maxTeams, revealOrder, shuffle, teamSizes } from './teams';

const sequence = (...values: number[]) => () => values.shift()!;
const players = ['Anna', 'Ben', 'Cleo', 'Dan', 'Eli'];

describe('teams', () => {
  it('splits unevenly by at most one player', () => {
    expect(teamSizes(5, 2)).toEqual([3, 2]);
    expect(teamSizes(7, 3)).toEqual([3, 2, 2]);
    expect(teamSizes(6, 3)).toEqual([2, 2, 2]);
    expect(teamSizes(4, 3)).toEqual([2, 1, 1]);
  });

  it('never splits into single-player teams only', () => {
    expect(maxTeams(5)).toBe(4);
    expect(teamSizes(5, 4)).toEqual([2, 1, 1, 1]);
    expect(() => teamSizes(5, 5)).toThrow(RangeError);
    expect(() => teamSizes(2, 2)).toThrow(RangeError); // two players cannot form teams
  });

  it('puts every player in exactly one team without changing the input', () => {
    const input = [...players];
    const teams = assignTeams(input, 2, sequence(3, 1, 2, 0));
    expect(teams.map((t) => t.length)).toEqual([3, 2]);
    expect(teams.flat().sort()).toEqual(players);
    expect(input).toEqual(players);
  });

  it('is fair: every possible draw gives a different order, so all are equally likely', () => {
    const orders = new Set<string>();
    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 3; b++) {
        for (let c = 0; c < 2; c++) orders.add(assignTeams([1, 2, 3, 4], 2, sequence(a, b, c)).flat().join());
      }
    }
    expect(orders.size).toBe(24);
  });

  it('rejects impossible team counts', () => {
    for (const count of [0, 1, 6, 2.5]) expect(() => assignTeams(players, count, sequence())).toThrow(RangeError);
    expect(() => assignTeams(['Anna'], 2, sequence())).toThrow(RangeError);
  });

  it('reveals one player per team in turn', () => {
    expect(revealOrder([[1, 2, 3], [4, 5]])).toEqual([1, 4, 2, 5, 3]);
  });

  it('shuffles a copy, using every item once', () => {
    const input = [...players];
    const shuffled = shuffle(input, sequence(0, 0, 0, 0));
    expect(shuffled).toEqual(['Ben', 'Cleo', 'Dan', 'Eli', 'Anna']);
    expect(input).toEqual(players);
    expect(shuffle(players, sequence(4, 3, 2, 1))).toEqual(players); // every element swaps with itself
  });
});
