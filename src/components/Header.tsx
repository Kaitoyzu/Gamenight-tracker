import { Link } from 'react-router-dom';
import { LogoDog, DachshundHead } from './art/Dachshund';

/** Avatar slot: default dachshund silhouette; uploaded pics will get the same brown ring. */
export function AvatarSlot() {
  return (
    <div title="Profile (coming later)" className="grid size-[52px] place-items-center rounded-full border-[3px] border-brown bg-tint">
      <DachshundHead className="h-[30px] w-9" />
    </div>
  );
}

export function Header() {
  return (
    <header className="flex items-center justify-between border-b-2 border-ink px-14 py-5">
      <Link to="/" className="flex items-center gap-3.5 text-[26px] font-extrabold tracking-tight">
        <LogoDog /> Long Boi Lounge
      </Link>
      <AvatarSlot />
    </header>
  );
}
