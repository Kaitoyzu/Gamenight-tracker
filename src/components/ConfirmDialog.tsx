import { useRef, type ReactNode } from 'react';
import { afterRelease } from '@/lib/press';
import { useModalDialog } from './useModalDialog';

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm(): void | Promise<void>;
  onCancel(): void;
  /** Destructive actions get the red delete button instead of the brown one. */
  destructive?: boolean;
}

/**
 * Modal confirmation in the app's own style (native <dialog>: focus is trapped, Esc cancels).
 * Focus starts on Cancel so Enter never destroys anything by accident, and goes back to the
 * element that opened the dialog when it closes. Opening and closing wait for the pressed
 * button to spring back (useModalDialog).
 */
export function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel, destructive = true }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const { ref } = useModalDialog({ open, onOpen: () => cancelRef.current?.focus() });

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      className="m-auto w-[640px] max-w-[90vw] rounded-box border-4 border-ink bg-white p-10 text-ink backdrop:bg-ink/50"
      onCancel={(e) => { e.preventDefault(); onCancel(); }}
      onClick={(e) => { if (e.target === ref.current) onCancel(); }}
    >
      {open && (
        <>
          <h2 id="confirm-title" className="mb-3 text-4xl font-extrabold tracking-tight">{title}</h2>
          <div className="text-xl">{children}</div>
          <div className="mt-8 flex justify-end gap-4">
            <button ref={cancelRef} className="btn btn-alt" onClick={() => void afterRelease().then(onCancel)}>Cancel</button>
            <button className={destructive ? 'btn btn-danger' : 'btn'} onClick={() => void afterRelease().then(onConfirm)}>{confirmLabel}</button>
          </div>
        </>
      )}
    </dialog>
  );
}
