import { useState } from 'react';
import { useData } from '@/data/DataProvider';
import { MAX_TEXT_LENGTH } from '@/domain/limits';

export interface NightFormValue {
  name: string;
  location: string;
  players: string[];
  /** `YYYY-MM-DD`; only shown when set (editing). New nights start today. */
  day?: string;
}

interface Props {
  value: NightFormValue;
  onChange(value: NightFormValue): void;
  autoFocusPlayers?: boolean;
}

/** Name, location, (date) and player chips. Shared by the new-night and edit-night screens. */
export function NightForm({ value, onChange, autoFocusPlayers = true }: Props) {
  const { snapshot } = useData();
  const [draft, setDraft] = useState('');
  const { name, location, players, day } = value;
  const set = (patch: Partial<NightFormValue>) => onChange({ ...value, ...patch });

  const has = (n: string) => players.some((p) => p.toLowerCase() === n.trim().toLowerCase());
  const add = (n: string) => {
    const v = n.trim();
    if (v && !has(v)) set({ players: [...players, v] });
  };
  const known = snapshot.players.map((p) => p.name).filter((n) => !has(n));

  return (
    <div className="grid grid-cols-[1fr_1.3fr] items-start gap-16">
      <div>
        <label className="label" htmlFor="nn">Night name (optional)</label>
        <input id="nn" className="field" maxLength={MAX_TEXT_LENGTH} value={name} onChange={(e) => set({ name: e.target.value })} placeholder="Friday Catan crew" />
        <label className="label mt-5" htmlFor="nl">Location (optional)</label>
        <input id="nl" className="field" maxLength={MAX_TEXT_LENGTH} value={location} onChange={(e) => set({ location: e.target.value })} placeholder="Anna’s place" />
        {day !== undefined && (
          <>
            <label className="label mt-5" htmlFor="nd">Date</label>
            <input id="nd" type="date" required className="field" value={day} onChange={(e) => set({ day: e.target.value })} />
          </>
        )}
      </div>
      <div>
        <label className="label" htmlFor="np">Add player (press Enter)</label>
        <input
          id="np" className="field" maxLength={MAX_TEXT_LENGTH} autoFocus={autoFocusPlayers} value={draft} placeholder="Type a name"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { add(draft); setDraft(''); } }}
        />
        <div className="my-3.5 flex flex-wrap gap-2.5">
          {players.map((p, i) => (
            <span key={p} className="inline-flex items-center gap-2.5 rounded-full border-[3px] border-ink bg-tint py-2 pl-[18px] pr-2 text-xl font-bold">
              {p}
              <button aria-label={`Remove ${p}`} className="size-7 cursor-pointer rounded-full bg-ink text-white" onClick={() => set({ players: players.filter((_, j) => j !== i) })}>×</button>
            </span>
          ))}
        </div>
        {known.length > 0 && (
          <>
            <span className="label">Known players</span>
            <div className="flex flex-wrap gap-2.5">
              {known.map((k) => (
                <button key={k} className="cursor-pointer rounded-full border-[3px] border-dashed border-ink px-[18px] py-2 text-xl font-bold hover:bg-tint" onClick={() => add(k)}>+ {k}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

