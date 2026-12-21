import { useCallback, useEffect, useRef } from 'react';
import { afterRelease } from '@/lib/press';

/**
 * Shared behaviour of every pop-up (a native <dialog> opened with showModal). Use it for new pop-ups too.
 * - Opens only after the button that opened it has sprung back (see src/lib/press.ts), so the press
 *   is seen; `close()` waits the same way for the button that closes it. Esc and a backdrop click
 *   involve no button and act at once.
 * - `onOpen` runs right after opening, e.g. to move the focus.
 * - Closing (also by unmounting or `open` turning false) gives the focus back to the element
 *   that opened the pop-up.
 * `open` is for pop-ups that stay mounted while hidden; others are mounted only while shown.
 */
export function useModalDialog({ open = true, onOpen }: { open?: boolean; onOpen?(dialog: HTMLDialogElement): void } = {}) {
  const ref = useRef<HTMLDialogElement>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return;
    const opener = document.activeElement as HTMLElement | null;
    let active = true;
    void afterRelease().then(() => {
      if (!active || d.open) return;
      d.showModal();
      onOpenRef.current?.(d);
    });
    return () => {
      active = false;
      if (d.open) d.close();
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  /** Closes the pop-up after the pressed button has sprung back; fires the dialog's `close` event. */
  const close = useCallback(async () => {
    await afterRelease();
    ref.current?.close();
  }, []);

  return { ref, close };
}
