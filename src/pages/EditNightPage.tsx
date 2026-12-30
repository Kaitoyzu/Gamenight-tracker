import { copy } from '@/copy';
import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useNight } from '@/data/useNight';
import { useButtonNavigate } from '@/lib/press';
import { formatDay, parseDay, playersWithScores, runningNight, withDay } from '@/domain/nightEdit';
import type { Player } from '@/domain/types';
import { ButtonLink } from '@/components/ButtonLink';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DeleteNightButton } from '@/components/DeleteNightButton';
import { Divider } from '@/components/Divider';
import { NightForm, type NightFormValue } from '@/components/NightForm';

/** Edit name, location, date and players of a night, running or finished. */
export default function EditNightPage() {
  const { id } = useParams();
  const data = useNight(id);
  if (!data) return <Navigate to="/" replace />;
  return <EditNight key={data.night.id} {...data} />;
}

function EditNight({ night, players, games }: NonNullable<ReturnType<typeof useNight>>) {
  const { snapshot, updateNight, reopenNight } = useData();
  const blocked = !!runningNight(snapshot.nights, night.id); // only one night in progress at a time
  const navigate = useButtonNavigate();
  const [form, setForm] = useState<NightFormValue>({
    name: night.name, location: night.location, players: players.map((p) => p.name), day: formatDay(night.date),
  });
  const [confirming, setConfirming] = useState<Player[] | null>(null);
  // After saving: a running night goes back to its screen, a finished one back home.
  const back = night.endedAt ? '/' : `/night/${night.id}`;

  const kept = (p: Player) => form.players.some((n) => n.trim().toLowerCase() === p.name.toLowerCase());
  const scored = new Set(playersWithScores(night.playerIds, games));
  const losingScores = players.filter((p) => !kept(p) && scored.has(p.id));

  const save = async () => {
    await updateNight(night.id, {
      name: form.name, location: form.location, date: withDay(night.date, form.day ?? ''), playerNames: form.players,
    });
    navigate(back);
  };
  const trySave = () => (losingScores.length ? setConfirming(losingScores) : save());
  const names = (ps: Player[]) => ps.map((p) => p.name).join(ps.length > 2 ? ', ' : ' and ');

  return (
    <>
      <h1 className="mb-3 text-6xl">{copy.editNight.title}</h1>
      <p className="text-xl">
        {copy.editNight.intro.before}<b>{night.name || copy.common.unnamedNight}</b>{copy.editNight.intro.after}
      </p>
      <Divider />
      <NightForm value={form} onChange={setForm} autoFocusPlayers={false} />
      <div className="mt-8 flex items-center gap-4">
        <ButtonLink to="/" className="btn btn-alt">Cancel</ButtonLink>
        <button className="btn" disabled={form.players.length < 2 || !parseDay(form.day ?? '')} onClick={trySave}>Save changes</button>
        {form.players.length < 2 && <span className="opacity-75">{copy.editNight.tooFewPlayers}</span>}
        {form.players.length >= 2 && losingScores.length > 0 && (
          <span className="font-bold">{copy.editNight.losesScores(names(losingScores))}</span>
        )}
      </div>
      <Divider />
      <div className="flex items-center gap-4">
        {night.endedAt && (
          <button className="btn btn-alt" disabled={blocked} onClick={async () => { await reopenNight(night.id); navigate(`/night/${night.id}`); }}>
            {copy.editNight.reopen}
          </button>
        )}
        <DeleteNightButton nightId={night.id} redirectTo="/" />
        <span className="opacity-75">
          {!night.endedAt
            ? copy.editNight.running
            : blocked
              ? <b>{copy.editNight.reopenBlocked}</b>
              : copy.editNight.reopenHint}
        </span>
      </div>
      <ConfirmDialog
        open={!!confirming}
        title={copy.editNight.removeTitle(confirming?.length ?? 0)}
        confirmLabel={copy.editNight.removeConfirm}
        onCancel={() => setConfirming(null)}
        onConfirm={async () => {
          // Saving goes to another screen, which removes the pop-up. Close it only if saving fails.
          try { await save(); } catch (e) { setConfirming(null); throw e; }
        }}
      >
        <p>
          <b>{names(confirming ?? [])}</b>{copy.editNight.removeBody(confirming?.length ?? 0)}
        </p>
      </ConfirmDialog>
    </>
  );
}
