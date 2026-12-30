export type TimeOfDay = 'morning' | 'noon' | 'afternoon' | 'evening';

/** Hour at which each time of day starts. The evening lasts until the next morning. */
const STARTS: [number, TimeOfDay][] = [[18, 'evening'], [14, 'afternoon'], [11, 'noon'], [6, 'morning']];

/**
 * Local weekday (0 = Sunday) and time of day of a timestamp, for the suggested name of a night (issue #7).
 * The hours after midnight still belong to the evening before: Saturday 00:30 is Friday evening.
 */
export function nightMoment(ts: number): { weekday: number; timeOfDay: TimeOfDay } {
  const d = new Date(ts);
  const timeOfDay = STARTS.find(([hour]) => d.getHours() >= hour)?.[1];
  return timeOfDay ? { weekday: d.getDay(), timeOfDay } : { weekday: (d.getDay() + 6) % 7, timeOfDay: 'evening' };
}
