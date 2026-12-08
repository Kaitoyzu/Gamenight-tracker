import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { useNight } from '@/data/useNight';
import { nightWinners } from '@/domain/scoring';
import { Divider } from '@/components/Divider';
import { DachshundBar, Trophy } from '@/components/art/Dachshund';
import { Leaderboard } from '@/components/Leaderboard';
import { GameList } from '@/components/GameList';
import { DeleteNightButton } from '@/components/DeleteNightButton';

export default function SummaryPage() {
  const { id } = useParams();
  const data = useNight(id);
  const { reopenNight } = useData();
  const navigate = useNavigate();
  const from: Record<string, number> | undefined = useLocation().state?.from;
  if (!data) return <Navigate to="/" replace />;
  const { night, players, games, names, ranked } = data;
  const winners = nightWinners(ranked);

  return (
    <>
      <div className="flex items-center gap-10 rounded-3xl border-4 border-ink bg-tint px-12 py-8">
        <Trophy />
        <div>
          <small className="text-lg font-extrabold uppercase tracking-widest text-brown">Winner of the night</small>
          <h1 className="my-1 text-7xl">{games.length ? winners.map((w) => w.player.name).join(' & ') : 'No winner yet'}</h1>
          <div className="text-[26px] font-bold">{winners[0]?.points ?? 0} points · {games.length} games</div>
        </div>
        <div className="flex-1"><DachshundBar pct={100} lead /></div>
      </div>
      <Divider />
      <h2 className="mb-4 text-3xl font-bold">Final standings</h2>
      <Leaderboard ranked={ranked} from={from} />
      <h2 className="mb-4 mt-8 text-3xl font-bold">Games played</h2>
      <div className="max-w-[900px]"><GameList games={games} players={players} names={names} fromSummary /></div>
      <div className="mt-8 flex items-center gap-4">
        <Link to="/" className="btn">Back home</Link>
        <Link to={`/night/${night.id}/edit`} className="btn btn-alt">Edit night</Link>
        {night.endedAt && (
          <button className="btn btn-alt" onClick={async () => { await reopenNight(night.id); navigate(`/night/${night.id}`); }}>
            Reopen night
          </button>
        )}
        <DeleteNightButton nightId={night.id} redirectTo="/" />
      </div>
    </>
  );
}
