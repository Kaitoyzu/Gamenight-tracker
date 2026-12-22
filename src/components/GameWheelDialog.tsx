import { useEffect, useRef, useState } from 'react';
import { Wheel, type WheelSegment } from './Wheel';

interface Props {
  games: WheelSegment[];
  onUse(boardGameId: string): void; // the winner's key
  onClose(): void;
}

/** Full-screen overlay with the wheel, for the table display. Esc closes it. */
export function GameWheelDialog({ games, onUse, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [winner, setWinner] = useState<WheelSegment>();
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    // showModal() focuses the first button (Close); Enter/Space should spin right away.
    // preventScroll: the dialog opens at its own top even if Spin is below the fold.
    dialog.current?.querySelector<HTMLButtonElement>('[data-spin]')?.focus({ preventScroll: true });
  }, []);

  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="wheel-title"
      className="m-auto w-[min(1100px,94vw)] rounded-2xl border-[3px] border-ink bg-white p-6 text-ink backdrop:bg-ink/60"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="wheel-title" className="text-4xl font-extrabold">What do we play next?</h2>
        <button type="button" className="btn btn-alt" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-10">
        <Wheel
          key={games.map((g) => g.key).join()} segments={games} spinLabel={winner ? 'Spin again' : 'Spin'}
          onSpinStart={() => setWinner(undefined)} onResult={setWinner}
        />
        <div aria-live="polite" className="text-center">
          {winner && (
            <div className="rounded-2xl border-[3px] border-brown bg-tint p-8">
              <small className="text-lg font-bold uppercase tracking-widest text-brown">Next up</small>
              <p className="mb-6 mt-2 break-words text-6xl font-extrabold">{winner.label}</p>
              <button type="button" className="btn" onClick={() => onUse(winner.key)}>Play this game</button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
