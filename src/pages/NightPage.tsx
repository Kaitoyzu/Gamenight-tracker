import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useNight } from '@/data/useNight';
import { rankPlayers } from '@/domain/scoring';
import { Divider } from '@/components/Divider';
import { EmptyState } from '@/components/EmptyState';
import { Leaderboard } from '@/components/Leaderboard';
import { GameList } from '@/components/GameList';
import { NowPlayingStrip } from '@/components/NowPlayingStrip';
import { GamePoolEditor } from '@/components/GamePoolEditor';
import { GameWheelDialog } from '@/components/GameWheelDialog';
import { TeamWheelDialog } from '@/components/TeamWheelDialog';
import { poolStatus, remainingGames, suggestedNames } from '@/domain/pool';
import { formatDate } from '@/lib/format';

/** Night in progress. Doubles as the table display: big, readable from a few meters away. */
export default function NightPage() {
  const { id } = useParams();
  const data = useNight(id);
  const { snapshot, finishNight, addToPool, removeFromPool } = useData();
  const navigate = useNavigate();
  const [spinning, setSpinning] = useState(false);
  const [makingTeams, setMakingTeams] = useState(false);
  if (!data) return <Navigate to="/" replace />;
  const { night, players, games, names, ranked } = data;
  const last = games[games.length - 1];
  const pool = poolStatus(night.gamePoolIds, games);
  const open = remainingGames(night.gamePoolIds, games);
  const left = open.length;
  const canSpin = left >= 2;

  return (
    <>
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <h1 className="text-6xl">{night.name || 'Game night'}</h1>
          <p className="mt-1.5 text-xl">{formatDate(night.date)}{night.location ? ` · ${night.location}` : ''}</p>
        </div>
        <button className="btn btn-alt" onClick={() => setMakingTeams(true)}>Make teams</button>
        <button className="btn btn-alt" disabled={!games.length} onClick={async () => { await finishNight(night.id); navigate(`/night/${night.id}/summary`); }}>
          Finish night
        </button>
        <Link to={`/night/${night.id}/add`} className="btn">+ Add game result</Link>
      </div>
      <Divider />
      {games.length ? <Leaderboard ranked={ranked} /> : <EmptyState />}
      <div className="grid grid-cols-[1.4fr_1fr] gap-12">
        <div>
          <h2 className="mb-4 text-3xl font-bold">Games tonight</h2>
          <GameList games={games} players={players} names={names} />
        </div>
        <div className="space-y-8">
          {last && (
            <div className="rounded-2xl border-[3px] border-brown bg-tint px-6 py-[18px]">
              <small className="text-[15px] font-bold uppercase tracking-widest text-brown">Latest game</small>
              <h3 className="mb-1 text-3xl font-bold">{names[last.boardGameId]}</h3>
              {rankPlayers(players, [last]).map((r, i) => (
                <div key={r.player.id}>{i + 1}. {r.player.name} — <b>{r.points}</b></div>
              ))}
            </div>
          )}
          {(!night.endedAt || pool.length > 0) && (
            <div>
              <h2 className="mb-1 text-3xl font-bold">Game pool</h2>
              <p className="mb-4 text-xl">
                {pool.length ? `${left} of ${pool.length} still to play` : 'No games in the pool yet.'}
              </p>
              {!night.endedAt && (
                <div className="mb-5">
                  <button className="btn" disabled={!canSpin} aria-describedby={canSpin ? undefined : 'spin-hint'} onClick={() => setSpinning(true)}>
                    Spin for next game
                  </button>
                  {!canSpin && <p id="spin-hint" className="mt-2 text-lg">The wheel needs at least 2 unplayed games in the pool.</p>}
                </div>
              )}
              <GamePoolEditor
                entries={pool.map((e) => ({ key: e.boardGameId, name: names[e.boardGameId] ?? 'Game', played: e.played }))}
                suggestions={suggestedNames([], snapshot.boardGames.filter((b) => !night.gamePoolIds.includes(b.id)), [])}
                onAdd={(name) => void addToPool(night.id, name)}
                onRemove={(boardGameId) => void removeFromPool(night.id, boardGameId)}
                readOnly={!!night.endedAt}
              />
            </div>
          )}
        </div>
      </div>
      <NowPlayingStrip />
      {makingTeams && <TeamWheelDialog players={players} onClose={() => setMakingTeams(false)} />}
      {spinning && !night.endedAt && (
        <GameWheelDialog
          games={open.map((boardGameId) => ({ key: boardGameId, label: names[boardGameId] ?? 'Game' }))}
          onUse={(name) => navigate(`/night/${night.id}/add`, { state: { gameName: name } })}
          onClose={() => setSpinning(false)}
        />
      )}
    </>
  );
}
