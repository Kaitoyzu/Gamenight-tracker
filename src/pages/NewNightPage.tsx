import { useState } from 'react';
import { useData } from '@/data/DataProvider';
import { useButtonNavigate } from '@/lib/press';
import { ButtonLink } from '@/components/ButtonLink';
import { Divider } from '@/components/Divider';
import { NightForm, type NightFormValue } from '@/components/NightForm';
import { GamePoolEditor } from '@/components/GamePoolEditor';
import { sameName, suggestedNames } from '@/domain/pool';
import { runningNight } from '@/domain/nightEdit';

export default function NewNightPage() {
  const { snapshot, startNight } = useData();
  const running = runningNight(snapshot.nights);
  const navigate = useButtonNavigate();
  const [form, setForm] = useState<NightFormValue>({ name: '', location: '', players: [] });
  const { name, location, players } = form;
  const [pool, setPool] = useState<string[]>([]);
  const knownGames = suggestedNames([], snapshot.boardGames, []);
  const addGame = (n: string) => {
    const v = knownGames.find((k) => sameName(k, n)) ?? n.trim(); // keep the known spelling
    setPool((p) => (p.some((x) => sameName(x, v)) ? p : [...p, v]));
  };

  return (
    <>
      <h1 className="mb-3 text-6xl">New night</h1>
      <p className="text-xl">Who’s at the table? Guests can be added by just typing a name.</p>
      <Divider />
      <NightForm value={form} onChange={setForm} />
      <div className="mt-8">
        <h2 className="mb-1 text-3xl font-bold">Game pool (optional)</h2>
        <p className="mb-4 text-xl">Which games could hit the table tonight? You can change this later.</p>
        <GamePoolEditor
          entries={pool.map((name) => ({ key: name, name }))}
          suggestions={knownGames.filter((k) => !pool.some((x) => sameName(x, k)))}
          onAdd={addGame}
          onRemove={(key) => setPool((p) => p.filter((x) => x !== key))}
        />
      </div>
      <div className="mt-8 flex items-center gap-4">
        <ButtonLink to="/" className="btn btn-alt">Cancel</ButtonLink>
        <button
          className="btn btn-lg" disabled={players.length < 2 || !!running}
          onClick={async () => navigate(`/night/${await startNight({ name, location, playerNames: players, poolNames: pool })}`)}
        >
          Start night
        </button>
        {running ? (
          <span className="font-bold">There is still a night in progress, finish it to start a new one.</span>
        ) : players.length < 2 && <span className="opacity-75">Add at least two players.</span>}
      </div>
    </>
  );
}
