import { Link } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { EmptyState } from '@/components/EmptyState';
import { DeleteNightButton } from '@/components/DeleteNightButton';
import { formatDate } from '@/lib/format';
import { downloadText } from '@/lib/download';
import { nightWinners, rankPlayers } from '@/domain/scoring';

export default function HomePage() {
  const { snapshot, exportJson } = useData();
  const nights = [...snapshot.nights].sort((a, b) => b.date - a.date);
  const active = nights.find((n) => !n.endedAt);

  const winnerOf = (nightId: string) => {
    const n = snapshot.nights.find((x) => x.id === nightId)!;
    const players = n.playerIds.flatMap((id) => snapshot.players.filter((p) => p.id === id));
    const games = snapshot.games.filter((g) => g.nightId === nightId);
    return nightWinners(rankPlayers(players, games)).map((w) => w.player.name).join(', ');
  };

  return (
    <div className="grid grid-cols-[1fr_1.3fr] items-start gap-16">
      <div>
        <h1 className="mb-3 text-6xl leading-[1.05]">Long games.<br />Long boi.</h1>
        <p className="mb-7 text-xl">Track every board game of the night and watch the longest dog take the lead.</p>
        <div className="flex items-center gap-4">
          <Link to="/new" className="btn">Start a new night</Link>
          {active && <Link to={`/night/${active.id}`} className="btn btn-alt">Resume night</Link>}
        </div>
        {nights.length > 0 && (
          <button className="mt-7 cursor-pointer text-base underline" onClick={async () => downloadText('long-boi-lounge.json', await exportJson())}>
            Export history (JSON)
          </button>
        )}
      </div>
      <div>
        <h2 className="mb-4 text-3xl font-bold">Past nights</h2>
        {nights.length === 0 ? (
          <EmptyState text="No nights yet. Time to play." />
        ) : (
          nights.map((n) => {
            const games = snapshot.games.filter((g) => g.nightId === n.id).length;
            return (
              <div key={n.id} className="card group cursor-default">
                <Link to={n.endedAt ? `/night/${n.id}/summary` : `/night/${n.id}`} className="flex flex-1 items-center gap-5">
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold group-hover:underline">{n.name || 'Game night'}</h3>
                    <small className="text-[17px]">
                      {formatDate(n.date)}{n.location ? ` · ${n.location}` : ''} · {n.playerIds.length} players · {games} games
                    </small>
                  </div>
                  <span className="tag">{n.endedAt ? `Winner: ${winnerOf(n.id)}` : 'In progress'}</span>
                </Link>
                <Link to={`/night/${n.id}/edit`} className="btn btn-alt btn-sm" aria-label={`Edit night ${n.name || 'Game night'}`}>Edit</Link>
                <DeleteNightButton nightId={n.id} className="btn btn-danger-alt btn-sm" />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
