import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import type { GamePlayed, Player } from '@/domain/types';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  games: GamePlayed[];
  players: Player[];
  names: Record<string, string>; // boardGameId -> name
  /** Set on the summary screen, so editing returns there. */
  fromSummary?: boolean;
}

/** Results of a night, newest first, each with edit and delete. */
export function GameList({ games, players, names, fromSummary }: Props) {
  const { deleteGame } = useData();
  const [deleting, setDeleting] = useState<GamePlayed | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  // The deleted row took its button with it; keep keyboard users in the list.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    listRef.current?.focus();
  }, [games.length]);
  const name = (g: GamePlayed) => names[g.boardGameId] ?? 'Game';

  return (
    <div ref={listRef} tabIndex={-1} className="rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-tint-strong">
      {!games.length && <p className="text-xl">No games yet. Time to play.</p>}
      {[...games].reverse().map((g) => (
        <div key={g.id} className="flex items-center gap-3 border-b-2 border-tint py-3 text-xl">
          <b className="text-[22px]">{name(g)}</b>
          <span className="flex-1 text-right text-[17px]">
            {players.map((p) => `${p.name} ${g.scores[p.id] ?? 0}`).join(' · ')}
          </span>
          <Link
            to={`/night/${g.nightId}/game/${g.id}/edit${fromSummary ? '?from=summary' : ''}`}
            className="btn btn-alt btn-sm"
            aria-label={`Edit result of ${name(g)}`}
          >
            Edit
          </Link>
          <button className="btn btn-danger-alt btn-sm" onClick={() => setDeleting(g)} aria-label={`Delete result of ${name(g)}`}>
            Delete
          </button>
        </div>
      ))}
      <ConfirmDialog
        open={!!deleting}
        title="Delete this result?"
        confirmLabel="Delete result"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          refocus.current = true;
          setDeleting(null);
          await deleteGame(deleting.id);
        }}
      >
        {deleting && (
          <p>
            The result of <b>{name(deleting)}</b> ({players.map((p) => `${p.name} ${deleting.scores[p.id] ?? 0}`).join(' · ')}) will
            be deleted and the standings recalculated. This cannot be undone.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
