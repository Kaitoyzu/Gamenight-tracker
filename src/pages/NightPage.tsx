import { copy } from '@/copy';
import { useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useOldStandings } from '@/data/useOldStandings';
import { useNight } from '@/data/useNight';
import { useButtonNavigate } from '@/lib/press';
import { EmptyState } from '@/components/EmptyState';
import { Leaderboard } from '@/components/Leaderboard';
import { MoreBelow } from '@/components/MoreBelow';
import { NightResults } from '@/components/NightResults';
import { NightStash } from '@/components/NightStash';
import { EditNightLink } from '@/components/EditNightLink';
import { GameWheelDialog } from '@/components/GameWheelDialog';
import { canRemoveFromPool, knownPoolIds, poolStatus, remainingGames, suggestedNames } from '@/domain/pool';
import { canEditResults } from '@/domain/nightEdit';
import { formatDate } from '@/lib/format';

/** Night in progress. Doubles as the table display: big, readable from a few meters away. */
export default function NightPage() {
  const { id } = useParams();
  const data = useNight(id);
  const { snapshot, finishNight, addToPool, removeFromPool } = useData();
  const navigate = useButtonNavigate();
  const { from, played } = useOldStandings();
  const [spinning, setSpinning] = useState(false);
  const lists = useRef<HTMLDivElement>(null);
  if (!data) return <Navigate to="/" replace />;
  const { night, players, games, names, ranked } = data;
  const pool = poolStatus(night.gamePoolIds, games);
  // Entries without a known game are listed (so they can be removed) but never counted or spun.
  const playable = knownPoolIds(night.gamePoolIds, snapshot.boardGames);
  const open = remainingGames(playable, games);
  const left = open.length;
  const canSpin = left >= 2;

  return (
    <>
      {/* Fills the window, so the lists start right below it; an arrow at the edge hints at them. With more than
          five players the leaderboard, and with it this block, gets longer than the window. */}
      <div className="-mt-10 flex min-h-svh flex-col pt-[calc(15*var(--u))] pb-3">
        <div className="mb-[calc(36*var(--u))] grid grid-cols-[minmax(200px,1fr)_minmax(0,auto)_minmax(200px,1fr)] items-start">
          <div className="col-start-2 text-center">
            <h1 className="truncate text-[length:calc(38*var(--u))] leading-[1.2]" title={night.name}>{night.name || copy.common.unnamedNight}</h1>
            <p className="truncate text-[length:max(16px,22*var(--u))]">{formatDate(night.date)}{night.location ? ` · ${night.location}` : ''}</p>
          </div>
          <div className="flex items-start justify-between pl-2">
            <EditNightLink nightId={night.id} nightName={night.name} className="size-5" />
            <button className="btn btn-alt px-5 py-2 text-lg whitespace-nowrap" disabled={!games.length} onClick={async () => { await finishNight(night.id); navigate(`/night/${night.id}/summary`); }}>
              {copy.night.finish}
            </button>
          </div>
        </div>
        {games.length
          ? <Leaderboard ranked={ranked} from={from} onPlayed={played} fit />
          : <div className="grid flex-1 place-items-center"><EmptyState text={copy.night.empty} /></div>}
        <div className="mt-auto flex flex-col items-center gap-2.5 pt-3">
          {left === 1 ? (
            // Nothing to pick from: skip the wheel and go straight to the result screen.
            <button className="btn btn-lg min-w-[300px]" onClick={() => navigate(`/night/${night.id}/add`, { state: { boardGameId: open[0] } })}>
              {copy.night.playLast}
            </button>
          ) : (
            <button className="btn btn-lg min-w-[300px]" disabled={!canSpin} onClick={() => setSpinning(true)}>
              {canSpin ? copy.night.spin : copy.night.poolDone}
            </button>
          )}
          <Link to={`/night/${night.id}/add`} className="link-quiet">{copy.night.addResult}</Link>
        </div>
        <MoreBelow target={lists} />
      </div>
      <div ref={lists} className="mx-auto grid max-w-[960px] grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-18 pt-11">
        <section>
          <h2 className="mb-2.5 text-center text-[22px] font-bold">{copy.night.gamesTitle}</h2>
          <NightResults games={games} players={players} names={names} editable={canEditResults(night)} />
        </section>
        <section>
          <h2 className="mb-2.5 text-center text-[22px] font-bold">{copy.night.poolTitle}</h2>
          <p className="text-center">{playable.length ? copy.night.poolLeft(left, playable.length) : copy.night.poolEmpty}</p>
          <NightStash
            entries={pool.map((e) => ({
              key: e.boardGameId,
              name: names[e.boardGameId] ?? copy.common.unknownGame,
              played: e.played,
              removable: canRemoveFromPool(e.boardGameId, games, snapshot.boardGames),
            }))}
            suggestions={suggestedNames([], snapshot.boardGames.filter((b) => !night.gamePoolIds.includes(b.id)), [])}
            onAdd={(name) => void addToPool(night.id, name)}
            onRemove={(boardGameId) => void removeFromPool(night.id, boardGameId)}
            readOnly={!!night.endedAt}
          />
        </section>
      </div>
      {spinning && !night.endedAt && (
        <GameWheelDialog
          games={open.map((boardGameId) => ({ key: boardGameId, label: names[boardGameId] }))}
          onUse={(boardGameId) => navigate(`/night/${night.id}/add`, { state: { boardGameId } })}
          onClose={() => setSpinning(false)}
        />
      )}
    </>
  );
}
