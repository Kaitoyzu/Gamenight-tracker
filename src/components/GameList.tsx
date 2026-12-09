import type { GamePlayed, Player } from '@/domain/types';

interface Props {
  games: GamePlayed[];
  players: Player[];
  names: Record<string, string>; // boardGameId -> name
  /** Shown when there are no games. Screens with their own empty state pass a different hint. */
  emptyText?: string;
}

export function GameList({ games, players, names, emptyText = 'No games yet. Time to play.' }: Props) {
  if (!games.length) return <p className="text-xl">{emptyText}</p>;
  return (
    <>
      {[...games].reverse().map((g) => (
        <div key={g.id} className="flex items-center justify-between gap-3 border-b-2 border-tint py-3 text-xl">
          <b className="text-[22px]">{names[g.boardGameId] ?? 'Game'}</b>
          <span className="text-right text-[17px]">
            {players.map((p) => `${p.name} ${g.scores[p.id] ?? 0}`).join(' · ')}
          </span>
        </div>
      ))}
    </>
  );
}
