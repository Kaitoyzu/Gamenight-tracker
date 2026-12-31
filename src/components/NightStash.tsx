import { copy } from '@/copy';
import { useState } from 'react';
import { MAX_TEXT_LENGTH } from '@/domain/limits';

interface Props {
  /** `removable: false` hides the × (games played this night). */
  entries: { key: string; name: string; played: boolean; removable: boolean }[];
  suggestions: string[]; // known games not in the pool yet
  onAdd(name: string): void;
  onRemove(key: string): void;
  readOnly: boolean;
}

/** The game pool on the night screen as a plain list: open games first, played ones below. */
export function NightStash({ entries, suggestions, onAdd, onRemove, readOnly }: Props) {
  const [draft, setDraft] = useState('');
  const sorted = [...entries].sort((a, b) => Number(a.played) - Number(b.played));

  return (
    <>
      {!readOnly && (
        <input
          aria-label={copy.pool.add} maxLength={MAX_TEXT_LENGTH} autoComplete="off" placeholder={copy.pool.addExample}
          className="my-2 w-full rounded-box border border-brown bg-white px-3 py-2 text-lg"
          value={draft} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) { onAdd(draft); setDraft(''); } }}
        />
      )}
      <ul>
        {sorted.map((e) => (
          <li key={e.key} className={`flex items-center gap-2.5 py-1 text-lg ${e.played ? 'text-brown' : 'font-semibold'}`}>
            <span className="min-w-0 flex-1 break-words">{e.name}</span>
            {e.played && <span className="shrink-0">{copy.common.played}</span>}
            {!readOnly && e.removable && (
              <button
                aria-label={copy.common.remove(e.name)} onClick={() => onRemove(e.key)}
                className="size-7 shrink-0 cursor-pointer !rounded-full text-xl leading-none opacity-50 hover:bg-tint hover:opacity-100 focus-visible:opacity-100"
              >×</button>
            )}
          </li>
        ))}
      </ul>
      {!readOnly && suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <span>{copy.pool.knownGames}</span>
          {suggestions.map((s) => (
            <button key={s} className="link-quiet max-w-full break-words" onClick={() => onAdd(s)}>+ {s}</button>
          ))}
        </div>
      )}
    </>
  );
}
