import { copy } from '@/copy';
import { useState } from 'react';
import { Wheel, type WheelSegment } from './Wheel';
import { useModalDialog } from './useModalDialog';

interface Props {
  games: WheelSegment[];
  onUse(boardGameId: string): void; // the winner's key
  onClose(): void;
}

/** Full-screen overlay with the wheel, for the table display. Esc closes it. */
export function GameWheelDialog({ games, onUse, onClose }: Props) {
  const [winner, setWinner] = useState<WheelSegment>();
  // showModal() focuses the first button (Close); Enter/Space should spin right away.
  // preventScroll: the dialog opens at its own top even if Spin is below the fold.
  const { ref: dialog, close, leave } = useModalDialog({
    onOpen: (d) => d.querySelector<HTMLButtonElement>('[data-spin]')?.focus({ preventScroll: true }),
  });

  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="wheel-title"
      className="popup w-[1100px]"
    >
      <div className="popup-head">
        <h2 id="wheel-title" className="text-4xl font-extrabold">{copy.gameWheel.title}</h2>
        <button type="button" className="btn btn-alt" onClick={() => void close()}>Close</button>
      </div>
      <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-10">
        <Wheel
          key={games.map((g) => g.key).join()} segments={games} spinLabel={winner ? copy.wheel.again : copy.wheel.spin}
          onSpinStart={() => setWinner(undefined)} onResult={setWinner}
        />
        <div aria-live="polite">
          {winner ? (
            <div className="rounded-box border border-tint-strong bg-tint p-8">
              <small className="text-lg font-bold uppercase tracking-widest text-brown">{copy.gameWheel.result}</small>
              <p className="mb-6 mt-2 break-words text-6xl font-extrabold">{winner.label}</p>
              <button type="button" className="btn" onClick={() => void leave(() => onUse(winner.key))}>{copy.gameWheel.use}</button>
            </div>
          ) : (
            // Keeps the place of the drawn game, about as high as its box, so nothing jumps.
            <div aria-hidden="true" className="rounded-box border-2 border-dashed border-tint-strong p-8">
              <small className="text-lg font-bold uppercase tracking-widest text-brown">{copy.gameWheel.result}</small>
              <p className="grid h-[150px] place-items-center text-[112px] leading-none font-extrabold text-tint-strong">?</p>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
