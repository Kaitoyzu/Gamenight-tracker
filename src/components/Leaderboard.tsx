import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DachshundBar } from './art/Dachshund';
import { barPercent, type RankedPlayer } from '@/domain/scoring';

interface Props {
  ranked: RankedPlayer[];
  /** Points before a change made on another screen; the board starts there and moves to `ranked`. */
  from?: Record<string, number>;
  /** Called once the move from `from` has played. */
  onPlayed?(): void;
}

const SETTLE_MS = 250; // old standings stay this long before moving
const MOVE_MS = 500; // length of the move

/** Large, table-readable leaderboard: every player is a dachshund, the longest one leads. */
export function Leaderboard({ ranked, from, onPlayed }: Props) {
  const [settled, setSettled] = useState(!from);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), SETTLE_MS);
    const done = from && onPlayed ? setTimeout(onPlayed, SETTLE_MS + MOVE_MS) : undefined;
    return () => { clearTimeout(t); clearTimeout(done); };
  }, []);
  const shown = settled || !from
    ? ranked
    : ranked.map((r) => ({ ...r, points: from[r.player.id] ?? 0 })).sort((a, b) => b.points - a.points);
  const max = Math.max(1, ...shown.map((r) => r.points));

  // Rows that change rank slide from their old place to the new one.
  const rows = useRef(new Map<string, HTMLDivElement>());
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    rows.current.forEach((el, id) => {
      const before = tops.current.get(id);
      const top = el.offsetTop;
      if (before !== undefined && before !== top) {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: 'ease' });
      }
      tops.current.set(id, top);
    });
  });

  return (
    <div className="mb-6 mt-2">
      {shown.map((r, i) => {
        const lead = r.points === shown[0].points && r.points > 0;
        return (
          <div
            key={r.player.id}
            ref={(el) => { if (el) rows.current.set(r.player.id, el); else rows.current.delete(r.player.id); }}
            className="grid grid-cols-[70px_260px_1fr_150px] items-center gap-4 border-b-2 border-tint py-2.5"
          >
            <div className={`text-center text-[40px] font-extrabold ${i === 0 ? 'text-brown' : ''}`}>{i + 1}</div>
            <div className="truncate text-[34px] font-extrabold">{r.player.name}</div>
            <div className="h-[100px]"><DachshundBar pct={barPercent(r.points, max)} lead={lead} /></div>
            <div className={`text-right text-[56px] font-extrabold tracking-tight ${i === 0 ? 'text-brown' : ''}`}>{r.points}</div>
          </div>
        );
      })}
    </div>
  );
}
