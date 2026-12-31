import { copy } from '@/copy';
import { Link } from 'react-router-dom';
import { LogoDog } from './art/Dachshund';

/** Header line of every screen except the start page, which shows the name and the dog in large, and the
    night in progress, which leaves the window to the leaderboard (App.tsx). */
export function Header() {
  return (
    <header className="flex items-center border-b-2 border-ink px-14 py-5">
      <Link to="/" className="flex items-center gap-3.5 text-[26px] font-extrabold tracking-tight">
        <LogoDog /> {copy.app.name}
      </Link>
    </header>
  );
}
