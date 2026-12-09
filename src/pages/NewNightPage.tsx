import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { Divider } from '@/components/Divider';
import { MAX_TEXT_LENGTH } from '@/domain/limits';

export default function NewNightPage() {
  const { snapshot, startNight } = useData();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [players, setPlayers] = useState<string[]>([]);
  const [draft, setDraft] = useState('');

  const has = (n: string) => players.some((p) => p.toLowerCase() === n.toLowerCase());
  const add = (n: string) => {
    const v = n.trim();
    if (v && !has(v)) setPlayers([...players, v]);
  };
  const known = snapshot.players.map((p) => p.name).filter((n) => !has(n));

  return (
    <>
      <h1 className="mb-3 text-6xl">New night</h1>
      <p className="text-xl">Who’s at the table? Guests can be added by just typing a name.</p>
      <Divider />
      <div className="grid grid-cols-[1fr_1.3fr] items-start gap-16">
        <div>
          <label className="label" htmlFor="nn">Night name (optional)</label>
          <input id="nn" className="field" maxLength={MAX_TEXT_LENGTH} value={name} onChange={(e) => setName(e.target.value)} placeholder="Friday Catan crew" />
          <label className="label mt-5" htmlFor="nl">Location (optional)</label>
          <input id="nl" className="field" maxLength={MAX_TEXT_LENGTH} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Anna’s place" />
        </div>
        <div>
          <label className="label" htmlFor="np">Add player (press Enter)</label>
          <input
            id="np" className="field" maxLength={MAX_TEXT_LENGTH} autoFocus value={draft} placeholder="Type a name"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { add(draft); setDraft(''); } }}
          />
          <div className="my-3.5 flex flex-wrap gap-2.5">
            {players.map((p, i) => (
              <span key={p} className="inline-flex items-center gap-2.5 rounded-full border-[3px] border-ink bg-tint py-2 pl-[18px] pr-2 text-xl font-bold">
                {p}
                <button aria-label={`Remove ${p}`} className="size-7 cursor-pointer rounded-full bg-ink text-white" onClick={() => setPlayers(players.filter((_, j) => j !== i))}>×</button>
              </span>
            ))}
          </div>
          {known.length > 0 && (
            <>
              <span className="label">Known players</span>
              <div className="flex flex-wrap gap-2.5">
                {known.map((k) => (
                  <button key={k} className="cursor-pointer rounded-full border-[3px] border-dashed border-ink px-[18px] py-2 text-xl font-bold hover:bg-tint" onClick={() => add(k)}>+ {k}</button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="mt-8 flex items-center gap-4">
        <Link to="/" className="btn btn-alt">Cancel</Link>
        <button
          className="btn" disabled={players.length < 2}
          onClick={async () => navigate(`/night/${await startNight({ name, location, playerNames: players })}`)}
        >
          Start night
        </button>
        {players.length < 2 && <span className="opacity-75">Add at least two players.</span>}
      </div>
    </>
  );
}
