import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useNight } from '@/data/useNight';
import { rankPlayers } from '@/domain/scoring';
import { Divider } from '@/components/Divider';
import { EmptyState } from '@/components/EmptyState';
import { Leaderboard } from '@/components/Leaderboard';
import { GameList } from '@/components/GameList';
import { NowPlayingStrip } from '@/components/NowPlayingStrip';
import { DeleteNightButton } from '@/components/DeleteNightButton';
import { formatDate } from '@/lib/format';

/** Night in progress. Doubles as the table display: big, readable from a few meters away. */
export default function NightPage() {
  const { id } = useParams();
  const data = useNight(id);
  const { finishNight } = useData();
  const navigate = useNavigate();
  const from: Record<string, number> | undefined = useLocation().state?.from;
  if (!data) return <Navigate to="/" replace />;
  const { night, players, games, names, ranked } = data;
  const last = games[games.length - 1];

  return (
    <>
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <h1 className="text-6xl">{night.name || 'Game night'}</h1>
          <p className="mt-1.5 text-xl">{formatDate(night.date)}{night.location ? ` · ${night.location}` : ''}</p>
        </div>
        <button className="btn btn-alt" disabled={!games.length} onClick={async () => { await finishNight(night.id); navigate(`/night/${night.id}/summary`); }}>
          Finish night
        </button>
        <Link to={`/night/${night.id}/add`} className="btn">+ Add game result</Link>
      </div>
      <Divider />
      {games.length ? <Leaderboard ranked={ranked} from={from} /> : <EmptyState />}
      <div className="grid grid-cols-[1.4fr_1fr] gap-12">
        <div>
          <h2 className="mb-4 text-3xl font-bold">Games tonight</h2>
          <GameList games={games} players={players} names={names} />
        </div>
        <div>
          {last && (
            <div className="rounded-2xl border-[3px] border-brown bg-tint px-6 py-[18px]">
              <small className="text-[15px] font-bold uppercase tracking-widest text-brown">Latest game</small>
              <h3 className="mb-1 text-3xl font-bold">{names[last.boardGameId]}</h3>
              {rankPlayers(players, [last]).map((r, i) => (
                <div key={r.player.id}>{i + 1}. {r.player.name} — <b>{r.points}</b></div>
              ))}
            </div>
          )}
        </div>
      </div>
      <NowPlayingStrip />
      <div className="mt-10 flex items-center gap-3">
        <Link to={`/night/${night.id}/edit`} className="btn btn-alt btn-sm">Edit night</Link>
        <DeleteNightButton nightId={night.id} redirectTo="/" className="btn btn-danger-alt btn-sm" />
      </div>
    </>
  );
}
