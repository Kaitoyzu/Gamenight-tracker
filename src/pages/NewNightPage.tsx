import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { Divider } from '@/components/Divider';
import { NightForm, type NightFormValue } from '@/components/NightForm';

export default function NewNightPage() {
  const { startNight } = useData();
  const navigate = useNavigate();
  const [form, setForm] = useState<NightFormValue>({ name: '', location: '', players: [] });
  const { name, location, players } = form;

  return (
    <>
      <h1 className="mb-3 text-6xl">New night</h1>
      <p className="text-xl">Who’s at the table? Guests can be added by just typing a name.</p>
      <Divider />
      <NightForm value={form} onChange={setForm} />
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
