import { formatDay } from '@/domain/nightEdit';

/** A night's date as shown in lists and headers: `DD.MM.YYYY`, e.g. `09.12.2026`. */
export const formatDate = (ts: number): string => formatDay(ts);
