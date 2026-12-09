import { DachshundHead } from './art/Dachshund';
import type { Snapshot } from '@/domain/types';
import type { RejectedChange, SyncState } from '@/storage';

/** Shown instead of the app when the server cannot be reached on start. */
export function LoadErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="grid place-items-center gap-4 py-32 text-center">
      <DachshundHead className="h-24 w-28" />
      <p className="text-2xl font-bold">Can't reach the kennel.</p>
      <p className="text-lg">{message}. Check that the server is running and the network is up.</p>
      <button className="btn mt-2" onClick={onRetry}>Try again</button>
    </div>
  );
}

/** What a rejected change was, in words. Long names are cut by the layout. */
function describe(change: RejectedChange['change'], snapshot: Snapshot): string {
  switch (change.kind) {
    case 'players': return `Player “${change.item.name}”`;
    case 'boardGames': return `Game “${change.item.name}”`;
    case 'nights': return `Night “${change.item.name || 'Game night'}”`;
    case 'games': {
      const game = snapshot.boardGames.find((b) => b.id === change.item.boardGameId)?.name;
      return game ? `Result for “${game}”` : 'Game result';
    }
    case 'deleteNight': return 'Deleting a night';
    case 'deleteGame': return 'Deleting a game result';
  }
}

/** Status at the bottom when saving fails, with the changes the server refused. Hidden while saves go through. */
export function SyncBanner({ state, snapshot, onRetry, onDiscard }: {
  state: SyncState;
  snapshot: Snapshot;
  onRetry: () => void;
  onDiscard: (key: string) => void;
}) {
  const { pending: n, rejected } = state;
  if (!state.error && !rejected.length) return null;
  const waiting = n > 0 && state.error
    ? `${n} change${n === 1 ? '' : 's'} not saved yet${state.retrying ? ', retrying automatically' : ''}. Your scores are kept on this screen.`
    : '';
  const refused = rejected.length
    ? `The server refused ${rejected.length} change${rejected.length === 1 ? '' : 's'}. Discard ${rejected.length === 1 ? 'it' : 'them'}, or retry once the problem is fixed.`
    : '';
  const text = refused ? `${refused} ${waiting}` : waiting ? `${waiting} (${state.error})` : state.error;
  return (
    <div role="status" className="fixed bottom-5 left-1/2 z-10 max-h-[60vh] w-[min(1000px,94vw)] -translate-x-1/2 overflow-y-auto rounded-2xl border-[3px] border-ink bg-tint px-6 py-3 text-lg">
      <div className="flex items-center gap-5 font-bold">
        <span className="flex-1">{text}</span>
        {(n > 0 || rejected.length > 0) && (
          <button className="cursor-pointer whitespace-nowrap underline" onClick={onRetry}>Retry now</button>
        )}
      </div>
      {rejected.length > 0 && (
        <ul className="mt-2 border-t-2 border-tint-strong">
          {rejected.map((r) => (
            <li key={r.key} className="flex items-center gap-5 border-b-2 border-tint-strong py-2 last:border-b-0">
              <span className="min-w-0 flex-1 truncate">
                <span className="font-bold">{describe(r.change, snapshot)}</span>: {r.error}
              </span>
              <button className="cursor-pointer whitespace-nowrap font-bold underline" onClick={() => onDiscard(r.key)}>Discard</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
