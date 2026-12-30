import { copy } from '@/copy';
import { useState } from 'react';
import { useData } from '@/data/DataProvider';
import { MAX_TEXT_LENGTH } from '@/domain/limits';
import { normalizeDay, parseDay } from '@/domain/nightEdit';

export interface NightFormValue {
  name: string;
  location: string;
  players: string[];
  /** `DD.MM.YYYY` as typed; only shown when set (editing). New nights start today. */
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
  const [dayTouched, setDayTouched] = useState(false); // the date hint waits until the field is left
  const { name, location, players, day } = value;
  const set = (patch: Partial<NightFormValue>) => onChange({ ...value, ...patch });

  const has = (n: string) => players.some((p) => p.toLowerCase() === n.trim().toLowerCase());
  const add = (n: string) => {
    const v = n.trim();
    if (v && !has(v)) set({ players: [...players, v] });
  };
  const known = snapshot.players.map((p) => p.name).filter((n) => !has(n));
  const dayOk = day === undefined || !!parseDay(day);
  const showDayHint = !dayOk && dayTouched;

  return (
    <div className="grid grid-cols-[1fr_1.3fr] items-start gap-16">
      <div>
        <label className="label" htmlFor="nn">{copy.nightForm.name}</label>
        <input id="nn" className="field" maxLength={MAX_TEXT_LENGTH} value={name} onChange={(e) => set({ name: e.target.value })} placeholder={copy.nightForm.nameExample} />
        <label className="label mt-5" htmlFor="nl">{copy.nightForm.location}</label>
        <input id="nl" className="field" maxLength={MAX_TEXT_LENGTH} value={location} onChange={(e) => set({ location: e.target.value })} placeholder={copy.nightForm.locationExample} />
        {day !== undefined && (
          <>
            {/* A text field, not <input type="date">: that one shows the browser's own format. */}
            <label className="label mt-5" htmlFor="nd">{copy.nightForm.date} <span className="font-normal">{copy.nightForm.dateFormat}</span></label>
            <input
              id="nd" required className="field" maxLength={10} autoComplete="off" placeholder={copy.nightForm.dateExample}
              aria-invalid={!dayOk} aria-describedby={showDayHint ? 'nd-hint' : undefined}
              value={day} onChange={(e) => set({ day: e.target.value })} onBlur={() => { set({ day: normalizeDay(day) }); setDayTouched(true); }}
            />
            {showDayHint && <p id="nd-hint" className="mt-1.5 font-bold">{copy.nightForm.dateInvalid}</p>}
          </>
        )}
      </div>
      <div>
        <label className="label" htmlFor="np">{copy.nightForm.player}</label>
        <input
          id="np" className="field" maxLength={MAX_TEXT_LENGTH} autoFocus={autoFocusPlayers} value={draft} placeholder={copy.nightForm.playerExample}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { add(draft); setDraft(''); } }}
        />
        <div className="my-3.5 flex flex-wrap gap-2.5">
          {players.map((p, i) => (
            <span key={p} className="inline-flex items-center gap-2.5 rounded-box border-[3px] border-ink bg-tint py-2 pl-[18px] pr-2 text-xl font-bold">
              {p}
              <button aria-label={copy.common.remove(p)} className="btn-remove" onClick={() => set({ players: players.filter((_, j) => j !== i) })}>×</button>
            </span>
          ))}
        </div>
        {known.length > 0 && (
          <>
            <span className="label">{copy.nightForm.knownPlayers}</span>
            <div className="flex flex-wrap gap-2.5">
              {known.map((k) => (
                <button key={k} className="cursor-pointer rounded-box border-[3px] border-dashed border-ink px-[18px] py-2 text-xl font-bold hover:bg-tint" onClick={() => add(k)}>+ {k}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

