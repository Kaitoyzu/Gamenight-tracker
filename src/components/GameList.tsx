import { copy } from '@/copy';
import type { GamePlayed, Player } from '@/domain/types';
import { PencilLink } from './PencilLink';

interface Props {
  games: GamePlayed[];
  players: Player[];
  names: Record<string, string>; // boardGameId -> name
  /** Shows the pencil per result. Only while the night is in progress (see canEditResults). */
  editable?: boolean;
  /** Shown when there are no games. */
  emptyText: string;
}

/** Results of a night, newest first. The pencil opens the edit screen, where a result can also be deleted. */
export function GameList({ games, players, names, editable, emptyText }: Props) {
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
          {editable && (
            <PencilLink to={`/night/${g.nightId}/game/${g.id}/edit`} label={copy.night.editResult(name(g))} className="size-6" />
          )}
        </div>
      ))}
    </div>
  );
}
