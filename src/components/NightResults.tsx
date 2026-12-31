import { copy } from '@/copy';
import { rankPlayers } from '@/domain/scoring';
import type { GamePlayed, Player } from '@/domain/types';
import { PencilLink } from './PencilLink';

interface Props {
  games: GamePlayed[];
  players: Player[];
  names: Record<string, string>; // boardGameId -> name
  /** Shows the pencil per result. Only while the night is in progress (see canEditResults). */
  editable: boolean;
}

/** Results on the night screen, newest first, each with its players from most to fewest points. */
export function NightResults({ games, players, names, editable }: Props) {
  if (!games.length) return <p className="text-center">{copy.night.gamesEmpty}</p>;
  return (
    <ul>
      {[...games].reverse().map((g) => {
        const name = names[g.boardGameId] ?? copy.common.unknownGame;
        return (
          <li key={g.id} className="border-t border-tint-strong py-2 first:border-t-0">
            <div className="flex items-center gap-2">
              <b className="min-w-0 flex-1 text-lg break-words">{name}</b>
              {editable && <PencilLink to={`/night/${g.nightId}/game/${g.id}/edit`} label={copy.night.editResult(name)} className="size-5" />}
            </div>
            <p className="break-words">{rankPlayers(players, [g]).map((r) => `${r.player.name} ${r.points}`).join(' · ')}</p>
          </li>
        );
      })}
    </ul>
  );
}
