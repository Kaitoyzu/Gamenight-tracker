import { copy } from '@/copy';
import type { BoardGame, GamePlayed, Night, Player, Snapshot } from '@/domain/types';
import type { Repository } from './repository';

/** Thrown for failed API calls. `retryable` is false when the server rejected the data itself (4xx). */
export class ApiError extends Error {
  constructor(message: string, public retryable: boolean) {
    super(message);
  }
}

/** Talks to the Postgres-backed API in `server/`. Every write is an idempotent upsert by id. */
export class ApiRepository implements Repository {
  constructor(private baseUrl = '') {}

  private async request(path: string, init?: RequestInit): Promise<Response> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/api${path}`, {
        ...init,
        headers: init?.body ? { 'content-type': 'application/json' } : undefined,
      });
    } catch {
      throw new ApiError(copy.errors.offline, true);
    }
    if (!res.ok) {
      const msg = await res.json().then((b) => b?.error as string, () => undefined);
      // 408/429 and 5xx are temporary; other 4xx mean the data was rejected.
      const retryable = res.status >= 500 || res.status === 408 || res.status === 429;
      throw new ApiError(msg || copy.errors.server(res.status), retryable);
    }
    return res;
  }

  private put(kind: string, item: { id: string }) {
    return this.request(`/${kind}/${encodeURIComponent(item.id)}`, { method: 'PUT', body: JSON.stringify(item) }).then(() => {});
  }

  private delete(kind: string, id: string) {
    return this.request(`/${kind}/${encodeURIComponent(id)}`, { method: 'DELETE' }).then(() => {});
  }

  async load(): Promise<Snapshot> {
    return (await this.request('/snapshot')).json();
  }
  savePlayer(p: Player) { return this.put('players', p); }
  saveBoardGame(g: BoardGame) { return this.put('board-games', g); }
  saveNight(n: Night) { return this.put('nights', n); }
  saveGame(g: GamePlayed) { return this.put('games', g); }
  deleteNight(id: string) { return this.delete('nights', id); }
  deleteGame(id: string) { return this.delete('games', id); }
  async exportJson() { return JSON.stringify(await this.load(), null, 2); }

  async importSnapshot(data: unknown): Promise<void> {
    await this.request('/import', { method: 'POST', body: JSON.stringify(data) });
  }
}
