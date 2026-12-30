import { copy } from '@/copy';
import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useOldStandings } from '@/data/useOldStandings';
import { useNight } from '@/data/useNight';
import { useButtonNavigate } from '@/lib/press';
import { rankPlayers } from '@/domain/scoring';
import { ButtonLink } from '@/components/ButtonLink';
import { Divider } from '@/components/Divider';
import { EmptyState } from '@/components/EmptyState';
import { Leaderboard } from '@/components/Leaderboard';
import { GameList } from '@/components/GameList';
import { EditNightLink } from '@/components/EditNightLink';
import { GamePoolEditor } from '@/components/GamePoolEditor';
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
  if (!data) return <Navigate to="/" replace />;
  const { night, players, games, names, ranked } = data;
  const last = games[games.length - 1];
  const pool = poolStatus(night.gamePoolIds, games);
  // Entries without a known game are listed (so they can be removed) but never counted or spun.
  const playable = knownPoolIds(night.gamePoolIds, snapshot.boardGames);
  const open = remainingGames(playable, games);
  const left = open.length;
  const canSpin = left >= 2;

  return (
    <>
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <h1 className="text-6xl">{night.name || copy.common.unnamedNight}</h1>
          <p className="mt-1.5 text-xl">{formatDate(night.date)}{night.location ? ` · ${night.location}` : ''}</p>
        </div>
        <EditNightLink nightId={night.id} nightName={night.name} className="size-10" />
        <button className="btn btn-alt" disabled={!games.length} onClick={async () => { await finishNight(night.id); navigate(`/night/${night.id}/summary`); }}>
          {copy.night.finish}
        </button>
        <ButtonLink to={`/night/${night.id}/add`} className="btn">{copy.night.addResult}</ButtonLink>
      </div>
      <Divider />
      {games.length ? <Leaderboard ranked={ranked} from={from} onPlayed={played} /> : <EmptyState text={copy.night.empty} />}
      <div className="grid grid-cols-[1.4fr_1fr] gap-12">
        <div>
          <h2 className="mb-4 text-3xl font-bold">{copy.night.gamesTitle}</h2>
          <GameList games={games} players={players} names={names} editable={canEditResults(night)} emptyText={copy.night.gamesEmpty} />
        </div>
        <div className="space-y-8">
          {last && (
            <div className="rounded-box border-[3px] border-brown bg-tint px-6 py-[18px]">
              <small className="text-[15px] font-bold uppercase tracking-widest text-brown">{copy.night.latest}</small>
              <h3 className="mb-1 text-3xl font-bold">{names[last.boardGameId]}</h3>
              {rankPlayers(players, [last]).map((r, i) => (
                <div key={r.player.id}>{i + 1}. {r.player.name} — <b>{r.points}</b></div>
              ))}
            </div>
          )}
          {(!night.endedAt || pool.length > 0) && (
            <div>
              <h2 className="mb-1 text-3xl font-bold">{copy.night.poolTitle}</h2>
              <p className="mb-4 text-xl">
                {playable.length ? copy.night.poolLeft(left, playable.length) : copy.night.poolEmpty}
              </p>
              {!night.endedAt && (
                <div className="mb-5">
                  {left === 1 ? (
                    // Nothing to pick from: skip the wheel and go straight to the result screen.
                    <button className="btn" onClick={() => navigate(`/night/${night.id}/add`, { state: { boardGameId: open[0] } })}>
                      {copy.night.playLast}
                    </button>
                  ) : (
                    <button className="btn" disabled={!canSpin} onClick={() => setSpinning(true)}>
                      {canSpin ? copy.night.spin : copy.night.poolDone}
                    </button>
                  )}
                </div>
              )}
              <GamePoolEditor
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
            </div>
          )}
        </div>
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
