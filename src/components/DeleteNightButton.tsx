import { copy } from '@/copy';
import { useState } from 'react';
import { useData } from '@/data/DataProvider';
import { useButtonNavigate } from '@/lib/press';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  nightId: string;
  className?: string;
  /** Where to go after deleting; omit to stay (e.g. on the home list). */
  redirectTo?: string;
}

/** "Delete night" with an in-app confirmation naming the night and the games that will be lost. */
export function DeleteNightButton({ nightId, className = 'btn btn-danger-alt', redirectTo }: Props) {
  const { snapshot, deleteNight } = useData();
  const navigate = useButtonNavigate();
  const [open, setOpen] = useState(false);
  const night = snapshot.nights.find((n) => n.id === nightId);
  if (!night) return null;
  const games = snapshot.games.filter((g) => g.nightId === nightId).length;
  const name = night.name || copy.common.unnamedNight;

  return (
    <>
      <button className={className} onClick={() => setOpen(true)} aria-label={copy.deleteNight.label(name)}>{copy.deleteNight.button}</button>
      <ConfirmDialog
        open={open}
        title={copy.deleteNight.title}
        confirmLabel={copy.deleteNight.button}
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          // Leave first (after the button sprang back), then delete.
          if (redirectTo) await navigate(redirectTo, { replace: true });
          else setOpen(false);
          await deleteNight(nightId);
        }}
      >
        <p>
          <b>{name}</b>{copy.deleteNight.body.middle}<b>{copy.deleteNight.body.games(games)}</b>{copy.deleteNight.body.after}
        </p>
      </ConfirmDialog>
    </>
  );
}
