import type { ReactNode } from 'react';
import { Link, type To } from 'react-router-dom';
import { useButtonNavigate } from '@/lib/press';

/** A link styled as a button (`className="btn …"`) that lets the button spring back before the screen changes. */
export function ButtonLink({ to, className, children }: { to: To; className: string; children: ReactNode }) {
  const navigate = useButtonNavigate();
  return (
    <Link
      to={to} className={className}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc.: as usual
        e.preventDefault();
        void navigate(to);
      }}
    >
      {children}
    </Link>
  );
}
