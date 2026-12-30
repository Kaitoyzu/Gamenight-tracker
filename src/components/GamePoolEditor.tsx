import { copy } from '@/copy';
import { useState } from 'react';
import { MAX_TEXT_LENGTH } from '@/domain/limits';

interface Props {
  /** `removable: false` hides the × (e.g. games played this night). Default: removable. */
  entries: { key: string; name: string; played?: boolean; removable?: boolean }[];
  suggestions: string[]; // known games not in the pool yet
  onAdd(name: string): void;
  onRemove(key: string): void;
  readOnly?: boolean;
}

/** The game pool as chips: type a new game or click a known one. Played games are tinted and ticked. */
export function GamePoolEditor({ entries, suggestions, onAdd, onRemove, readOnly }: Props) {
  const [draft, setDraft] = useState('');

  return (
    <>
      {!readOnly && (
        <>
          <label className="label" htmlFor="pool">{copy.pool.add}</label>
          <input
            id="pool" className="field max-w-[600px]" maxLength={MAX_TEXT_LENGTH} autoComplete="off" placeholder={copy.pool.addExample}
            value={draft} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) { onAdd(draft); setDraft(''); } }}
          />
        </>
      )}
      <ul className="my-3.5 flex flex-wrap gap-2.5">
        {entries.map((e) => {
          const removable = !readOnly && e.removable !== false;
          return (
            <li
              key={e.key}
              className={`inline-flex items-center gap-2.5 rounded-box border-[3px] py-2 pl-[18px] text-xl font-bold ${removable ? 'pr-2' : 'pr-[18px]'} ${e.played ? 'border-brown bg-tint' : 'border-ink bg-white'}`}
            >
              {e.name}
              {e.played && <span className="text-base text-brown">{copy.common.played}</span>}
              {removable && (
                <button aria-label={copy.common.remove(e.name)} className="btn-remove" onClick={() => onRemove(e.key)}>×</button>
              )}
            </li>
          );
        })}
      </ul>
      {!readOnly && suggestions.length > 0 && (
        <>
          <span className="label">{copy.pool.knownGames}</span>
          <div className="flex flex-wrap gap-2.5">
            {suggestions.map((s) => (
              <button key={s} className="cursor-pointer rounded-box border-[3px] border-dashed border-ink px-[18px] py-2 text-xl font-bold hover:bg-tint" onClick={() => onAdd(s)}>+ {s}</button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
