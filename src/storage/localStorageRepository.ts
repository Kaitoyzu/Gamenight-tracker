import { emptySnapshot, withNightDefaults, type Snapshot } from '@/domain/types';
import type { Repository } from './repository';

export const LOCAL_STORAGE_KEY = 'long-boi-lounge:v1';
const KEY = LOCAL_STORAGE_KEY;
const VERSION = 1; // bump + migrate in read() when the stored shape changes

export class LocalStorageRepository implements Repository {
  private snap: Snapshot | null = null;

  private read(): Snapshot {
    if (this.snap) return this.snap;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data: Snapshot = { ...emptySnapshot(), ...JSON.parse(raw).data };
        this.snap = { ...data, nights: data.nights.map(withNightDefaults) };
      }
    } catch {
      /* corrupt or unavailable storage: start empty */
    }
    return (this.snap ??= emptySnapshot());
  }

  private write(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: VERSION, data: this.snap }));
    } catch {
      /* storage full or blocked */
    }
  }

  private upsert<T extends { id: string }>(list: T[], item: T): void {
    const i = list.findIndex((x) => x.id === item.id);
    if (i >= 0) list[i] = item;
    else list.push(item);
    this.write();
  }

  async load() { return structuredClone(this.read()); }
  async savePlayer(p: Snapshot['players'][number]) { this.upsert(this.read().players, p); }
  async saveBoardGame(g: Snapshot['boardGames'][number]) { this.upsert(this.read().boardGames, g); }
  async saveNight(n: Snapshot['nights'][number]) { this.upsert(this.read().nights, n); }
  async saveGame(g: Snapshot['games'][number]) { this.upsert(this.read().games, g); }
  async deleteNight(id: string) {
    const s = this.read();
    s.nights = s.nights.filter((n) => n.id !== id);
    s.games = s.games.filter((g) => g.nightId !== id); // mirrors `on delete cascade` in Postgres
    this.write();
  }
  async deleteGame(id: string) {
    const s = this.read();
    s.games = s.games.filter((g) => g.id !== id);
    this.write();
  }
  async exportJson() { return JSON.stringify(this.read(), null, 2); }
}
