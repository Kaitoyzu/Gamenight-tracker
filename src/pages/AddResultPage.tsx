import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useNight } from '@/data/useNight';
import { Divider } from '@/components/Divider';

/**
 * Mouse + keyboard scoring: number fields, Tab/Enter to move on, big +/- buttons.
 * With a `gameId` in the route it edits that result instead of adding one.
 */
export default function AddResultPage() {
  const { id, gameId } = useParams();
  const data = useNight(id);
  const { snapshot, addGame, updateGame } = useData();
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const editing = data?.games.find((g) => g.id === gameId);
  const [gameName, setGameName] = useState(() => (editing && data?.names[editing.boardGameId]) || '');
  const [scores, setScores] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(editing?.scores ?? {}).map(([pid, n]) => [pid, String(n)])),
  );
  const gameRef = useRef<HTMLInputElement>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => gameRef.current?.focus(), []);
  if (!data) return <Navigate to="/" replace />;
  const { night, players, ranked } = data;
  const back = `/night/${night.id}${gameId && query.get('from') === 'summary' ? '/summary' : ''}`;
  if (gameId && !editing) return <Navigate to={back} replace />;

  const num = (pid: string) => parseInt(scores[pid] ?? '0', 10) || 0;
  const step = (pid: string, d: number) => setScores((s) => ({ ...s, [pid]: String(num(pid) + d) }));
  const save = async () => {
    if (!gameName.trim()) return gameRef.current?.focus();
    const points = Object.fromEntries(players.map((p) => [p.id, num(p.id)]));
    if (!editing) {
      await addGame(night.id, gameName, points);
      return navigate(back);
    }
    const from = Object.fromEntries(ranked.map((r) => [r.player.id, r.points]));
    await updateGame(editing.id, gameName, points);
    navigate(back, { state: { from } });
  };
  const focusInput = (i: number) => { inputs.current[i]?.focus(); inputs.current[i]?.select(); };

  return (
    <>
      <h1 className="mb-3 text-6xl">{editing ? 'Edit game result' : 'Add game result'}</h1>
      <p className="text-xl">Pick the game, then set points per player. Tab or Enter moves on.</p>
      <Divider />
      <label className="label" htmlFor="gn">Board game</label>
      <input
        id="gn" ref={gameRef} className="field max-w-[600px]" list="games" autoComplete="off" placeholder="e.g. Catan"
        value={gameName} onChange={(e) => setGameName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusInput(0); } }}
      />
      <datalist id="games">{snapshot.boardGames.map((b) => <option key={b.id} value={b.name} />)}</datalist>
      <div className="mt-6">
        {players.map((p, i) => (
          <div key={p.id} className="grid grid-cols-[260px_auto] items-center gap-5 border-b-2 border-tint py-3">
            <div className="truncate text-[32px] font-extrabold">{p.name}</div>
            <div className="flex items-center gap-2.5">
              <button tabIndex={-1} aria-label={`Minus for ${p.name}`} className="size-[68px] cursor-pointer rounded-2xl border-[3px] border-ink text-4xl font-extrabold hover:bg-brown hover:text-white" onClick={() => step(p.id, -1)}>−</button>
              <input
                ref={(el) => { inputs.current[i] = el; }}
                type="number" className="field !w-[140px] text-center !text-4xl font-extrabold" value={scores[p.id] ?? '0'}
                onChange={(e) => setScores((s) => ({ ...s, [p.id]: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); i < players.length - 1 ? focusInput(i + 1) : save(); } }}
              />
              <button tabIndex={-1} aria-label={`Plus for ${p.name}`} className="size-[68px] cursor-pointer rounded-2xl border-[3px] border-ink text-4xl font-extrabold hover:bg-brown hover:text-white" onClick={() => step(p.id, 1)}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 flex gap-4">
        <Link to={back} className="btn btn-alt">Cancel</Link>
        <button className="btn" onClick={save}>{editing ? 'Save changes' : 'Save result'}</button>
      </div>
    </>
  );
}
