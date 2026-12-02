import { DachshundBar } from './art/Dachshund';
import { barPercent, type RankedPlayer } from '@/domain/scoring';

/** Large, table-readable leaderboard: every player is a dachshund, the longest one leads. */
export function Leaderboard({ ranked }: { ranked: RankedPlayer[] }) {
  const max = Math.max(1, ...ranked.map((r) => r.points));
  return (
    <div className="mb-6 mt-2">
      {ranked.map((r, i) => {
        const lead = r.points === ranked[0].points && r.points > 0;
        return (
          <div key={r.player.id} className="grid grid-cols-[70px_260px_1fr_150px] items-center gap-4 border-b-2 border-tint py-2.5">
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
