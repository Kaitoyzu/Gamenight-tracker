import { Link } from 'react-router-dom';
import { useData } from '@/data/DataProvider';
import { DachshundBar } from '@/components/art/Dachshund';
import { ButtonLink } from '@/components/ButtonLink';
import { EmptyState } from '@/components/EmptyState';
import { StartNightLink } from '@/components/StartNightLink';
import { EditNightLink } from '@/components/EditNightLink';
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
    <>
      {/* Fills the window exactly: "Past nights" shows at its lower edge that there is more, the list
          itself starts right below, so no cut-off tiles are visible. Sizes scale with the window (--u). */}
      <div className="-mt-10 flex min-h-screen flex-col items-center pt-8 pb-12 text-center">
        <div className="flex flex-1 flex-col items-center justify-center pb-8">
          <div className="mb-[calc(14*var(--u))] w-[calc(260*var(--u))] [--dog-h:calc(89*var(--u))]"><DachshundBar pct={100} /></div>
          <h1 className="text-[length:calc(104*var(--u))] leading-none tracking-[-0.035em]">Long Boi Lounge</h1>
          <p className="mt-[calc(20*var(--u))] text-[length:calc(28*var(--u))] leading-[1.35]">Track every board game of the night and watch the longest dog take the lead.</p>
          <div className="mt-[calc(56*var(--u))] flex flex-col items-center gap-[calc(22*var(--u))]">
            <StartNightLink />
            {active && <ButtonLink to={`/night/${active.id}`} className="btn btn-alt">Resume night</ButtonLink>}
          </div>
        </div>
        <h2 id="past-nights" className="text-2xl font-bold">Past nights</h2>
      </div>
      <section aria-labelledby="past-nights" className="mx-auto max-w-[1000px] pt-1">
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
                <EditNightLink nightId={n.id} nightName={n.name} />
              </div>
            );
          })
        )}
        {nights.length > 0 && (
          <div className="mt-7 text-center">
            <button className="cursor-pointer text-base underline" onClick={async () => downloadText('long-boi-lounge.json', await exportJson())}>
              Export history (JSON)
            </button>
          </div>
        )}
      </section>
    </>
  );
}
