import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useNight } from '@/data/useNight';
import { Divider } from '@/components/Divider';
import { TeamWheelDialog } from '@/components/TeamWheelDialog';
import { MAX_SCORE, MAX_TEXT_LENGTH, parseScore } from '@/domain/limits';
import { knownPoolIds, quickPicks, sameName, suggestedNames } from '@/domain/pool';

/** Mouse + keyboard scoring: number fields, Tab/Enter to move on, big +/- buttons. */
export default function AddResultPage() {
  const { id } = useParams();
  const data = useNight(id);
  const { snapshot, addGame } = useData();
  const navigate = useNavigate();
  // The game wheel passes the id of its winner along in the navigation state.
  const wheelPick = (useLocation().state as { boardGameId?: string } | null)?.boardGameId;
  const prefill = snapshot.boardGames.find((b) => b.id === wheelPick)?.name ?? '';
  const [gameName, setGameName] = useState(prefill);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [makingTeams, setMakingTeams] = useState(false);
  const [teamOf, setTeamOf] = useState<Record<string, number>>({}); // playerId -> team number, only shown
  const gameRef = useRef<HTMLInputElement>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  // With the game already filled in, start at the first score.
  useEffect(() => {
    const first = prefill ? inputs.current[0] : gameRef.current;
    first?.focus();
    first?.select();
  }, []);
  if (!data) return <Navigate to="/" replace />;
  const { night, players, games, names } = data;
  const picks = quickPicks(knownPoolIds(night.gamePoolIds, snapshot.boardGames), games);

  const num = (pid: string) => parseScore(scores[pid] ?? '0');
  const step = (pid: string, d: number) => setScores((s) => ({ ...s, [pid]: String(parseScore(String(num(pid) + d))) }));
  // Keep partial input like "-" or "" while typing, but never more than the server accepts.
  const type = (pid: string, text: string) =>
    setScores((s) => ({ ...s, [pid]: Math.abs(parseInt(text, 10)) > MAX_SCORE ? String(parseScore(text)) : text }));
  const save = async () => {
    if (!gameName.trim()) return gameRef.current?.focus();
    await addGame(night.id, gameName, Object.fromEntries(players.map((p) => [p.id, num(p.id)])));
    navigate(`/night/${night.id}`);
  };
  const focusInput = (i: number) => { inputs.current[i]?.focus(); inputs.current[i]?.select(); };

  return (
    <>
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <h1 className="mb-3 text-6xl">Add game result</h1>
          <p className="text-xl">Pick the game, then set points per player. Tab or Enter moves on.</p>
        </div>
        <button type="button" className="btn btn-alt" onClick={() => setMakingTeams(true)}>Make teams</button>
      </div>
      <Divider />
      <label className="label" htmlFor="gn">Board game</label>
      <input
        id="gn" ref={gameRef} className="field max-w-[600px]" maxLength={MAX_TEXT_LENGTH} list="games" autoComplete="off" placeholder="e.g. Catan"
        value={gameName} onChange={(e) => setGameName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusInput(0); } }}
      />
      <datalist id="games">
        {suggestedNames(night.gamePoolIds, snapshot.boardGames, games).map((n) => <option key={n} value={n} />)}
      </datalist>
      {picks.length > 0 && (
        <div className="mt-4">
          <span className="label">From tonight’s pool</span>
          <div className="flex flex-wrap gap-2.5">
            {picks.map(({ boardGameId, played }) => {
              const name = names[boardGameId];
              const selected = sameName(name, gameName);
              return (
                <button
                  key={boardGameId} type="button" aria-pressed={selected}
                  className={`cursor-pointer rounded-full border-[3px] px-[18px] py-2 text-xl font-bold ${selected ? 'border-ink bg-brown text-white' : played ? 'border-dashed border-ink hover:bg-tint' : 'border-ink hover:bg-tint'}`}
                  onClick={() => { setGameName(name); focusInput(0); }}
                >
                  {name}{played && <span className="font-normal"> · ✓ played</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="mt-6">
        {players.map((p, i) => (
          <div key={p.id} className="grid grid-cols-[400px_auto] items-center gap-5 border-b-2 border-tint py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="truncate text-[32px] font-extrabold">{p.name}</span>
              {teamOf[p.id] && (
                <span className="shrink-0 rounded-full bg-tint-strong px-3.5 py-1 text-lg font-bold">Team {teamOf[p.id]}</span>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button tabIndex={-1} aria-label={`Minus for ${p.name}`} className="size-[68px] cursor-pointer rounded-2xl border-[3px] border-ink text-4xl font-extrabold hover:bg-brown hover:text-white" onClick={() => step(p.id, -1)}>−</button>
              <input
                ref={(el) => { inputs.current[i] = el; }}
                type="number" min={-MAX_SCORE} max={MAX_SCORE} step={1}
                className="field !w-[140px] text-center !text-4xl font-extrabold" value={scores[p.id] ?? '0'}
                onChange={(e) => type(p.id, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); i < players.length - 1 ? focusInput(i + 1) : save(); } }}
              />
              <button tabIndex={-1} aria-label={`Plus for ${p.name}`} className="size-[68px] cursor-pointer rounded-2xl border-[3px] border-ink text-4xl font-extrabold hover:bg-brown hover:text-white" onClick={() => step(p.id, 1)}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 flex gap-4">
        <Link to={`/night/${night.id}`} className="btn btn-alt">Cancel</Link>
        <button className="btn" onClick={save}>Save result</button>
      </div>
      {makingTeams && (
        <TeamWheelDialog
          players={players}
          onTeams={(teams) => setTeamOf(Object.fromEntries(teams.flatMap((t, i) => t.map((p) => [p.id, i + 1]))))}
          onClose={() => setMakingTeams(false)}
        />
      )}
    </>
  );
}
