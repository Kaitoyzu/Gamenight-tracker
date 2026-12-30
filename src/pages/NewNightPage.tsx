import { copy } from '@/copy';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useButtonNavigate } from '@/lib/press';
import { ButtonLink } from '@/components/ButtonLink';
import { Divider } from '@/components/Divider';
import { NightForm, type NightFormValue } from '@/components/NightForm';
import { GamePoolEditor } from '@/components/GamePoolEditor';
import { sameName, suggestedNames } from '@/domain/pool';
import { runningNight } from '@/domain/nightEdit';
import { nightMoment } from '@/domain/nightMoment';

export default function NewNightPage() {
  const { snapshot, startNight } = useData();
  const running = runningNight(snapshot.nights);
  // Checked only when the screen opens: starting a night makes it the running one before the screen changes.
  const [blocked] = useState(!!running);
  const navigate = useButtonNavigate();
  const [form, setForm] = useState<NightFormValue>(() => {
    const { weekday, timeOfDay } = nightMoment(Date.now());
    return { name: copy.newNight.suggestedName(weekday, timeOfDay), location: copy.nightForm.locationExample, players: [] };
  });
  const { name, location, players } = form;
  const [pool, setPool] = useState<string[]>([]);
  const knownGames = suggestedNames([], snapshot.boardGames, []);
  const addGame = (n: string) => {
    const v = knownGames.find((k) => sameName(k, n)) ?? n.trim(); // keep the known spelling
    setPool((p) => (p.some((x) => sameName(x, v)) ? p : [...p, v]));
  };

  if (blocked) return <Navigate to="/" replace />; // the start page says why

  return (
    <>
      <h1 className="mb-3 text-6xl">{copy.newNight.title}</h1>
      <p className="text-xl">{copy.newNight.intro}</p>
      <Divider />
      <NightForm value={form} onChange={setForm} />
      <div className="mt-8">
        <h2 className="mb-1 text-3xl font-bold">{copy.newNight.poolTitle}</h2>
        <p className="mb-4 text-xl">{copy.newNight.poolIntro}</p>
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
          {copy.newNight.start}
        </button>
        {players.length < 2 && <span className="opacity-75">{copy.newNight.tooFewPlayers}</span>}
      </div>
    </>
  );
}
