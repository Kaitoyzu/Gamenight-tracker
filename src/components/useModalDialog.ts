import { useCallback, useEffect, useRef } from 'react';
import { afterRelease } from '@/lib/press';

/**
 * Shared behaviour of every pop-up (a native <dialog> opened with showModal). Use it for new pop-ups too.
 * - Opens only after the button that opened it has sprung back (see src/lib/press.ts), so the press
 *   is seen; `close()` waits the same way for the button that closes it. Esc and a backdrop click
 *   involve no button and act at once.
 * - Animates in and out (index.css, `dialog`). Every way of closing goes through `close()`, also Esc:
 *   it plays the closing animation, then closes the native dialog, which fires its `close` event.
 *   React to that event (`onClose`), so that the content stays until the pop-up is gone.
 * - `close('some-value')` tells the `close` handler what was chosen, in `dialog.returnValue`; it is
 *   '' for a plain close and for Esc. Once a pop-up is closing, further calls are ignored.
 * - `onOpen` runs right after opening, e.g. to move the focus.
 * - Closing (also by unmounting or `open` turning false) gives the focus back to the element
 *   that opened the pop-up.
 * `open` is for pop-ups that stay mounted while hidden; others are mounted only while shown.
 */
export function useModalDialog({ open = true, onOpen }: { open?: boolean; onOpen?(dialog: HTMLDialogElement): void } = {}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const close = useCallback(async (returnValue = '') => {
    const d = ref.current;
    if (!d?.open || closing.current) return;
    closing.current = true;
    await afterRelease();
    d.dataset.closing = ''; // starts the closing animation
    // Only the dialog's own animation, not e.g. a wheel still spinning in it. None with reduced motion.
    await Promise.allSettled(d.getAnimations().map((a) => a.finished));
    if (d.open) d.close(returnValue);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return;
    const opener = document.activeElement as HTMLElement | null;
    let active = true;
    const onEsc = (e: Event) => { e.preventDefault(); void close(); };
    d.addEventListener('cancel', onEsc);
    void afterRelease().then(() => {
      if (!active || d.open) return;
      closing.current = false;
      delete d.dataset.closing;
      d.returnValue = '';
      d.showModal();
      onOpenRef.current?.(d);
    });
    return () => {
      active = false;
      d.removeEventListener('cancel', onEsc);
      if (d.open) d.close();
      if (opener?.isConnected) opener.focus();
    };
  }, [open, close]);

  return { ref, close };
}
