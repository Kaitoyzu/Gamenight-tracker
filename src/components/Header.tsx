import { Link } from 'react-router-dom';
import { LogoDog } from './art/Dachshund';

export function Header() {
  return (
    <header className="flex items-center border-b-2 border-ink px-14 py-5">
      <Link to="/" className="flex items-center gap-3.5 text-[26px] font-extrabold tracking-tight">
        <LogoDog /> Long Boi Lounge
      </Link>
    </header>
  );
}
