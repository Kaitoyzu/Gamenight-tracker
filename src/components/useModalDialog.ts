import { useCallback, useEffect, useRef } from 'react';
import { afterRelease } from '@/lib/press';

/**
 * Shared behaviour of every pop-up (a native <dialog> opened with showModal). Use it for new pop-ups too.
 * - Opens only after the button that opened it has sprung back (see src/lib/press.ts), so the press
 *   is seen; `close()` waits the same way for the button that closes it. Esc and a backdrop click
 *   involve no button and act at once.
 * - Animates in and out (index.css, `dialog`). `close()` is for going back to the screen behind (Close,
 *   Cancel, Esc, backdrop): it plays the closing animation, then closes the native dialog, which fires
 *   its `close` event. React to that event (`onClose`), so that the content stays until it is gone.
 * - `leave(action)` is for buttons that go on to another screen: no closing animation. The pop-up
 *   stays until the new screen replaces it, so the old screen does not show up in between.
 * - The first choice counts: after `close` or `leave`, further calls are ignored.
 * - `onOpen` runs right after opening, e.g. to move the focus.
 * - Closing (also by unmounting or `open` turning false) gives the focus back to the element
 *   that opened the pop-up.
 * `open` is for pop-ups that stay mounted while hidden; others are mounted only while shown.
 */
export function useModalDialog({ open = true, onOpen }: { open?: boolean; onOpen?(dialog: HTMLDialogElement): void } = {}) {
  const ref = useRef<HTMLDialogElement>(null);
  const chosen = useRef(false); // closing or leaving already
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const close = useCallback(async () => {
    const d = ref.current;
    if (!d?.open || chosen.current) return;
    chosen.current = true;
    await afterRelease();
    d.dataset.closing = ''; // starts the closing animation
    // Only the dialog's own animation, not e.g. a wheel still spinning in it. None with reduced motion.
    await Promise.allSettled(d.getAnimations().map((a) => a.finished));
    if (d.open) d.close();
  }, []);

  const leave = useCallback(async (action: () => void | Promise<void>) => {
    if (!ref.current?.open || chosen.current) return;
    chosen.current = true;
    await afterRelease();
    await action();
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
      chosen.current = false;
      delete d.dataset.closing;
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

  return { ref, close, leave };
}
