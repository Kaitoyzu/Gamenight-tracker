import { useEffect, useState, type RefObject } from 'react';

/** Small arrow at the lower edge of the window: there is more below. Fades once `target` comes into view. */
export function MoreBelow({ target }: { target: RefObject<HTMLElement | null> }) {
  const [reached, setReached] = useState(false);
  useEffect(() => {
    if (!target.current) return;
    const observer = new IntersectionObserver(([e]) => setReached(e.isIntersecting), { rootMargin: '0px 0px -20px' });
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [target]);
  return (
    <svg
      viewBox="0 0 40 14" aria-hidden="true" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
      className={`mx-auto mt-2 h-3 w-[34px] shrink-0 stroke-brown transition-opacity duration-300 ${reached ? 'opacity-0' : ''}`}
    >
      <path d="M4 3l16 8 16-8" />
    </svg>
  );
}
