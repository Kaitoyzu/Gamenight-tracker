import { copy } from '@/copy';
import { useState } from 'react';
import { MAX_TEXT_LENGTH } from '@/domain/limits';

interface Props {
  entries: { key: string; name: string }[];
  suggestions: string[]; // known games not in the pool yet
  onAdd(name: string): void;
  onRemove(key: string): void;
}

/** The game pool of a new night as chips: type a new game or click a known one. The night in progress has its own list (NightStash.tsx). */
export function GamePoolEditor({ entries, suggestions, onAdd, onRemove }: Props) {
  const [draft, setDraft] = useState('');

  return (
    <>
      <label className="label" htmlFor="pool">{copy.pool.add}</label>
      <input
        id="pool" className="field max-w-[600px]" maxLength={MAX_TEXT_LENGTH} autoComplete="off" placeholder={copy.pool.addExample}
        value={draft} onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) { onAdd(draft); setDraft(''); } }}
      />
      <ul className="my-3.5 flex flex-wrap gap-2.5">
        {entries.map((e) => (
          <li key={e.key} className="inline-flex items-center gap-2.5 rounded-box border-[3px] border-ink bg-white py-2 pr-2 pl-[18px] text-xl font-bold">
            {e.name}
            <button aria-label={copy.common.remove(e.name)} className="btn-remove" onClick={() => onRemove(e.key)}>×</button>
          </li>
        ))}
      </ul>
      {suggestions.length > 0 && (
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
