import { DachshundHead } from './art/Dachshund';
import type { SyncState } from '@/storage';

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

/** Small status line when saving fails. Hidden while saves go through. */
export function SyncBanner({ state, onRetry }: { state: SyncState; onRetry: () => void }) {
  if (!state.error) return null;
  const n = state.pending;
  const text = n
    ? `${n} change${n === 1 ? '' : 's'} not saved yet${state.retrying ? ', retrying automatically' : ''}. Your scores are kept on this screen. (${state.error})`
      : state.error;
  return (
    <div role="status" className="fixed bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-5 rounded-2xl border-[3px] border-ink bg-tint px-6 py-3 text-lg font-bold">
      <span>{text}</span>
      {state.error && n > 0 && (
        <button className="cursor-pointer whitespace-nowrap underline" onClick={onRetry}>Retry now</button>
      )}
    </div>
  );
}
