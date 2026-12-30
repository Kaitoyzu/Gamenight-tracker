import { describe, expect, it } from 'vitest';
import { copy } from '@/copy';
import { nightMoment } from './nightMoment';

// 1 January 2027 is a Friday.
const at = (day: number, hour: number, minute = 0) => nightMoment(new Date(2027, 0, day, hour, minute).getTime());

describe('nightMoment', () => {
  it('changes the time of day at 6, 11, 14 and 18', () => {
    const times = [[6, 0], [10, 59], [11, 0], [13, 59], [14, 0], [17, 59], [18, 0], [23, 59]].map(([h, m]) => at(1, h, m));
    expect(times.map((t) => t.timeOfDay)).toEqual(['morning', 'morning', 'noon', 'noon', 'afternoon', 'afternoon', 'evening', 'evening']);
    expect(times.every((t) => t.weekday === 5)).toBe(true);
  });

  it('counts the hours after midnight as the evening before', () => {
    expect(at(2, 0, 30)).toEqual({ weekday: 5, timeOfDay: 'evening' });
    expect(at(2, 5, 59)).toEqual({ weekday: 5, timeOfDay: 'evening' });
    expect(at(3, 1)).toEqual({ weekday: 6, timeOfDay: 'evening' }); // Sunday goes back to Saturday
  });

  it('gives the suggested name', () => {
    const { weekday, timeOfDay } = at(5, 15);
    expect(copy.newNight.suggestedName(weekday, timeOfDay)).toBe('Tuesday afternoon chase');
  });
});
