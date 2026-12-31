import { copy } from '@/copy';
import type { GamePlayed, Player } from '@/domain/types';

interface Props {
  games: GamePlayed[];
  players: Player[];
  names: Record<string, string>; // boardGameId -> name
  /** Shown when there are no games. */
  emptyText: string;
}

/** Results of a finished night, newest first. The night in progress has its own list (NightResults.tsx). */
export function GameList({ games, players, names, emptyText }: Props) {
  if (!games.length) return <p className="text-xl">{emptyText}</p>;
  const name = (g: GamePlayed) => names[g.boardGameId] ?? copy.common.unknownGame;
  return (
    <div>
      {[...games].reverse().map((g) => (
        <div key={g.id} className="flex items-center gap-3 border-b-2 border-tint py-3 text-xl">
          <b className="text-[22px]">{name(g)}</b>
          <span className="flex-1 text-right text-[17px]">
            {players.map((p) => `${p.name} ${g.scores[p.id] ?? 0}`).join(' · ')}
          </span>
        </div>
      ))}
    </div>
  );
}
