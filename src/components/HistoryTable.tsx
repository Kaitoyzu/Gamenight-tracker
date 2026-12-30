import { copy } from '@/copy';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { compactHistory, type HistoryEntry } from '@/domain/history';
import { formatDate } from '@/lib/format';
import { afterRelease } from '@/lib/press';
import { Trophy } from './art/Dachshund';
import { EditNightLink } from './EditNightLink';

/** The past nights, one line per night (issue #3). Starts compact; "Show all" opens the rest. */
export function HistoryTable({ entries }: { entries: HistoryEntry[] }) {
  const [showAll, setShowAll] = useState(false);
  const firstNew = useRef<HTMLAnchorElement>(null);
  const compact = compactHistory(entries);
  const shown = showAll ? entries : compact;

  // The button is gone after "Show all": keyboard users go on at the first night that was hidden.
  useEffect(() => { if (showAll) firstNew.current?.focus({ preventScroll: true }); }, [showAll]);

  return (
    <>
      {/* The rows are grids, which drops the table meaning in browsers, hence the roles. */}
      <table role="table" aria-labelledby="past-nights" className="history">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader">{copy.history.columns.date}</th>
            <th role="columnheader">{copy.history.columns.night}</th>
            <th role="columnheader">{copy.history.columns.place}</th>
            <th role="columnheader" className="text-right">{copy.history.columns.players}</th>
            <th role="columnheader" className="text-right">{copy.history.columns.games}</th>
            <th role="columnheader">{copy.history.columns.winner}</th>
            <th role="columnheader"><span className="sr-only">{copy.history.columns.edit}</span></th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {shown.map(({ night: n, players, games, winners }, i) => (
            <tr key={n.id} role="row" className={n.endedAt ? undefined : 'is-running'}>
              <td role="cell" className="tabular-nums">{formatDate(n.date)}</td>
              <td role="cell">
                {/* The link covers the whole row (index.css). */}
                <Link
                  ref={i === compact.length ? firstNew : undefined}
                  to={n.endedAt ? `/night/${n.id}/summary` : `/night/${n.id}`} className="history-link" title={n.name || undefined}
                >
                  {n.name ? <span className="block truncate font-bold">{n.name}</span> : <span className="opacity-65">{copy.common.unnamedNight}</span>}
                </Link>
              </td>
              <td role="cell" className="truncate" title={n.location || undefined}>{n.location}</td>
              <td role="cell" className="text-right tabular-nums">{players}</td>
              <td role="cell" className="text-right tabular-nums">{games}</td>
              <td role="cell">
                {!n.endedAt ? (
                  <span className="font-bold text-brown">{copy.history.running}</span>
                ) : winners.length ? (
                  <span className="flex items-center gap-[9px] font-bold" title={winners.join(', ')}>
                    <Trophy className="h-5 flex-none" />
                    <span className="truncate">{winners.join(', ')}</span>
                  </span>
                ) : (
                  <span className="opacity-65">{copy.history.noGames}</span>
                )}
              </td>
              <td role="cell" className="relative justify-self-end"><EditNightLink nightId={n.id} nightName={n.name} className="size-[26px]" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length < entries.length && (
        <div className="mt-[22px] text-center">
          <button className="btn btn-alt" onClick={async () => { await afterRelease(); setShowAll(true); }}>
            {copy.history.showAll(entries.length)}
          </button>
        </div>
      )}
    </>
  );
}
