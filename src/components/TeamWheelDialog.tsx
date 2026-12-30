import { copy } from '@/copy';
import { useEffect, useState } from 'react';
import { assignTeams, maxTeams, revealOrder, shuffle, teamSizes } from '@/domain/teams';
import type { Player } from '@/domain/types';
import { cryptoUint32 } from '@/lib/random';
import { Wheel } from './Wheel';
import { useModalDialog } from './useModalDialog';

interface Props {
  players: Player[]; // the night's players
  /** Called with the teams each time a draw is finished. */
  onTeams?(teams: Player[][]): void;
  onClose(): void;
}

interface Draw {
  round: number; // remounts the wheel on every new draw
  teams: Player[][];
  order: Player[];
  // Where the names sit on the wheel. Shuffled separately from `order`: in reveal order the next
  // stop would always be the neighbouring segment, and neighbours alternate teams.
  wheel: Player[];
  revealed: number; // how many players of `order` are shown
}

/** Full-screen team tool: choose players and team count, then spin. Nothing is stored. */
export function TeamWheelDialog({ players, onTeams, onClose }: Props) {
  const [out, setOut] = useState<string[]>([]); // ids of players sitting this one out
  const [wanted, setWanted] = useState(2);
  const [draw, setDraw] = useState<Draw>();

  const taking = players.filter((p) => !out.includes(p.id));
  const teamCount = Math.max(2, Math.min(wanted, maxTeams(taking.length)));
  const enough = maxTeams(taking.length) >= 2;
  const done = !!draw && draw.revealed >= draw.order.length;
  const stage = !draw ? 'setup' : done ? 'result' : 'draw';

  // Move the focus along with the stage. On the result it goes to the heading, not to a button,
  // so that one Enter too many does not throw the teams away.
  const focusStage = (d: HTMLDialogElement, options?: FocusOptions) =>
    d.querySelector<HTMLElement>(stage === 'draw' ? '[data-spin]' : '[data-focus]')?.focus(options);
  // When opening, keep the dialog at its own top; later stages may scroll to the focused control.
  const { ref: dialog, close } = useModalDialog({ onOpen: (d) => focusStage(d, { preventScroll: true }) });
  useEffect(() => {
    if (dialog.current?.open) focusStage(dialog.current);
  }, [stage, draw?.round]);

  useEffect(() => {
    if (done) onTeams?.(draw.teams);
  }, [done, draw?.round]);

  const start = () => {
    const teams = assignTeams(taking, teamCount, cryptoUint32);
    const order = revealOrder(teams);
    setDraw({ round: (draw?.round ?? 0) + 1, teams, order, wheel: shuffle(order, cryptoUint32), revealed: 0 });
  };
  // The last player has only one place left to go, so they are shown without a spin.
  const revealNext = () =>
    setDraw((d) => d && { ...d, revealed: d.revealed + 2 >= d.order.length ? d.order.length : d.revealed + 1 });

  const shown = new Set(draw?.order.slice(0, draw.revealed).map((p) => p.id));
  const latest = draw && !done && draw.revealed > 0 ? draw.order[draw.revealed - 1] : undefined;
  const teamOf = (p: Player) => draw!.teams.findIndex((t) => t.includes(p)) + 1;
  const summary = draw?.teams.map((t, i) => copy.teams.members(i + 1, t.map((p) => p.name))).join('. ');

  const teamCards = draw && (
    <ul
      className="grid gap-4"
      style={{ gridTemplateColumns: `repeat(${done ? Math.min(draw.teams.length, 4) : draw.teams.length > 3 ? 2 : 1}, minmax(0, 1fr))` }}
    >
      {draw.teams.map((team, i) => (
        <li key={i} className={`rounded-box border-[3px] border-brown bg-tint ${done ? 'p-6 text-center' : 'px-5 py-3'}`}>
          <h3 className="font-bold uppercase tracking-widest text-brown">
            <span className={done ? 'text-2xl' : 'text-lg'}>{copy.teams.team(i + 1)}</span>
          </h3>
          <ul className={`break-words font-extrabold ${done ? 'mt-2 text-4xl leading-snug' : 'text-2xl'}`}>
            {team.map((p) => (
              <li key={p.id}>{shown.has(p.id) ? p.name : <span className="text-brown" aria-label={copy.teams.openPlace}>?</span>}</li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );

  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="teams-title"
      className="m-auto w-[min(1100px,94vw)] rounded-box border-[3px] border-ink bg-white p-6 text-ink backdrop:bg-ink/60"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="teams-title" data-focus={done || undefined} tabIndex={-1} className="text-4xl font-extrabold outline-none">
          {done ? copy.teams.resultTitle : copy.teams.title}
        </h2>
        {/* After the draw, Close moves to the bottom row with the other actions. */}
        {!done && <button type="button" className="btn btn-alt" onClick={() => void close()}>Close</button>}
      </div>
      <p className="sr-only" aria-live="polite">
        {done ? summary : latest ? copy.teams.joins(latest.name, teamOf(latest)) : ''}
      </p>

      {!draw && (
        <div className="mt-4 space-y-6">
          <fieldset>
            <legend className="label">{copy.teams.who}</legend>
            <div className="flex flex-wrap gap-2.5">
              {players.map((p) => {
                const on = !out.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`inline-flex cursor-pointer items-center gap-2.5 rounded-box border-[3px] border-ink px-[18px] py-2 text-xl font-bold ${on ? 'bg-tint' : 'border-dashed bg-white'}`}
                  >
                    <input
                      type="checkbox" className="size-5 accent-brown" checked={on}
                      onChange={() => setOut(on ? [...out, p.id] : out.filter((id) => id !== p.id))}
                    />
                    {p.name}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div>
            <span className="label" id="team-count">{copy.teams.count}</span>
            <div className="flex items-center gap-4" role="group" aria-labelledby="team-count">
              <button type="button" className="btn btn-alt btn-step" aria-label={copy.teams.fewer} disabled={teamCount <= 2} onClick={() => setWanted(teamCount - 1)}>−</button>
              <output className="w-12 text-center text-4xl font-extrabold">{teamCount}</output>
              <button type="button" className="btn btn-alt btn-step" aria-label={copy.teams.more} disabled={teamCount >= maxTeams(taking.length)} onClick={() => setWanted(teamCount + 1)}>+</button>
              <p className="text-xl" aria-live="polite">
                {enough ? copy.teams.split(taking.length, teamSizes(taking.length, teamCount)) : copy.teams.tooFewPlayers}
              </p>
            </div>
          </div>
          <button type="button" data-focus className="btn min-w-[260px]" disabled={!enough} onClick={start}>{copy.teams.start}</button>
        </div>
      )}

      {draw && !done && (
        <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-10">
          <Wheel
            key={draw.round}
            segments={draw.wheel.map((p) => ({ key: p.id, label: shown.has(p.id) ? `✓ ${p.name}` : p.name }))}
            pick={() => draw.wheel.indexOf(draw.order[draw.revealed])} // lands on the next player of the draw
            spinLabel={latest ? copy.teams.spinNext : copy.wheel.spin}
            onResult={revealNext}
          />
          <div>
            <p className="mb-4 min-h-10 break-words text-3xl font-extrabold">
              {latest ? copy.teams.drawn(latest.name, teamOf(latest)) : copy.teams.firstSpin}
            </p>
            {teamCards}
          </div>
        </div>
      )}

      {done && (
        <div className="mt-6">
          {teamCards}
          <div className="mt-6 flex justify-center gap-4">
            <button type="button" className="btn btn-alt" onClick={() => setDraw(undefined)}>Restart</button>
            <button type="button" className="btn btn-alt" onClick={start}>{copy.wheel.again}</button>
            <button type="button" className="btn" onClick={() => void close()}>Close</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
