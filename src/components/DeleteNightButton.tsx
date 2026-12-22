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
  const name = night.name || 'Game night';

  return (
    <>
      <button className={className} onClick={() => setOpen(true)} aria-label={`Delete night ${name}`}>Delete night</button>
      <ConfirmDialog
        open={open}
        title="Delete this night?"
        confirmLabel="Delete night"
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          // Leave first (after the button sprang back), then delete.
          if (redirectTo) await navigate(redirectTo, { replace: true });
          else setOpen(false);
          await deleteNight(nightId);
        }}
      >
        <p>
          <b>{name}</b> will be deleted together with{' '}
          <b>{games === 1 ? '1 game' : `${games} games`}</b>. This cannot be undone.
        </p>
        <p className="mt-2 text-lg">Players and board games stay, they are used by other nights.</p>
      </ConfirmDialog>
    </>
  );
}
