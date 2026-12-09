import { Link } from 'react-router-dom';

/** Faded pencil that opens the edit screen of a night. Deleting a night also happens there. */
export function EditNightLink({ nightId, nightName, className = 'size-8' }: { nightId: string; nightName: string; className?: string }) {
  const label = `Edit night ${nightName || 'Game night'}`;
  return (
    <Link
      to={`/night/${nightId}/edit`} aria-label={label} title={label}
      className="inline-grid shrink-0 place-items-center rounded-lg p-1 text-ink opacity-40 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-tint-strong"
    >
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
        <path d="M14.5 5.5l3 3" />
      </svg>
    </Link>
  );
}
