import { withNightDefaults, type BoardGame, type GamePlayed, type Night, type Player, type Snapshot } from '@/domain/types';
import type { Repository } from './repository';

/**
 * Online-first repository with a write outbox (docs/adr/0001-persistent-storage.md).
 *
 * Saves resolve as soon as the change is queued in local storage, so a dropped Wi-Fi never loses a
 * score. The queue is sent to the remote repository in order, with players and board games always
 * ahead of the nights and games that may reference them, and retried with backoff. Loading needs the remote; pending
 * changes are laid over the loaded snapshot so the screen always shows them.
 */

export interface SyncState {
  pending: number; // changes not yet confirmed by the server
  error: string | null; // last error, null when everything is fine
  retrying: boolean; // a retry is scheduled automatically
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

type Op =
  | { kind: 'players'; item: Player }
  | { kind: 'boardGames'; item: BoardGame }
  | { kind: 'nights'; item: Night }
  | { kind: 'games'; item: GamePlayed };

interface Options {
  key?: string;
  retryDelaysMs?: number[];
  /** Runs before every load, e.g. the one-time import of old localStorage data. */
  beforeLoad?: () => Promise<void>;
  schedule?: (fn: () => void, ms: number) => unknown;
}

const isRetryable = (e: unknown) => (e as { retryable?: boolean })?.retryable !== false;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export class SyncingRepository implements Repository {
  private queue: Op[];
  private state: SyncState;
  private listeners = new Set<(s: SyncState) => void>();
  private flushing: Promise<void> | null = null;
  private attempt = 0;
  private timer = false;
  private dirty = false;
  private key: string;
  private delays: number[];
  private schedule: (fn: () => void, ms: number) => unknown;

  constructor(private remote: Repository, private store: KeyValueStore, private opts: Options = {}) {
    this.key = opts.key ?? 'long-boi-lounge:outbox';
    this.delays = opts.retryDelaysMs ?? [2_000, 5_000, 15_000, 30_000, 60_000];
    this.schedule = opts.schedule ?? ((fn, ms) => setTimeout(fn, ms));
    this.queue = this.readQueue();
    this.state = { pending: this.queue.length, error: null, retrying: false };
  }

  // --- sync status -------------------------------------------------------------------------

  getState(): SyncState {
    return this.state;
  }

  subscribe(fn: (s: SyncState) => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private set(patch: Partial<SyncState>) {
    this.state = { ...this.state, ...patch, pending: this.queue.length };
    for (const fn of this.listeners) fn(this.state);
  }

  // --- Repository -------------------------------------------------------------------------

  async load(): Promise<Snapshot> {
    if (this.opts.beforeLoad) {
      try {
        await this.opts.beforeLoad();
      } catch (e) {
        if (isRetryable(e)) throw e;
        // The server rejected the data; keep the app usable, the data stays where it was.
        this.set({ error: message(e) });
      }
    }
    await this.flush();
    return this.overlay(await this.remote.load());
  }

  savePlayer(item: Player) { return this.enqueue({ kind: 'players', item }); }
  saveBoardGame(item: BoardGame) { return this.enqueue({ kind: 'boardGames', item }); }
  saveNight(item: Night) { return this.enqueue({ kind: 'nights', item }); }
  saveGame(item: GamePlayed) { return this.enqueue({ kind: 'games', item }); }

  async exportJson(): Promise<string> {
    return JSON.stringify(this.overlay(await this.remote.load()), null, 2);
  }

  /** Sends queued changes now (e.g. "Retry now" button, browser came back online). */
  retryNow(): Promise<void> {
    this.attempt = 0;
    return this.flush();
  }

  // --- outbox -----------------------------------------------------------------------------

  private async enqueue(op: Op): Promise<void> {
    // A newer version of the same record replaces the queued one in place. Keeping the original
    // position preserves the order records were created in, which the foreign keys rely on.
    const i = this.queue.findIndex((q) => q.kind === op.kind && q.item.id === op.item.id);
    if (i >= 0) this.queue[i] = op;
    else if (op.kind === 'players' || op.kind === 'boardGames') {
      // These reference nothing, and an already queued night may now point at them (game pool).
      const j = this.queue.findIndex((q) => q.kind === 'nights' || q.kind === 'games');
      this.queue.splice(j < 0 ? this.queue.length : j, 0, op);
    } else this.queue.push(op);
    this.writeQueue();
    this.set({});
    void this.flush();
  }

  private flush(): Promise<void> {
    this.dirty = true;
    this.flushing ??= this.drain().finally(() => {
      this.flushing = null;
      // Something was queued after the drain finished but before this callback ran.
      if (this.dirty && this.queue.length) void this.flush();
    });
    return this.flushing;
  }

  private async drain(): Promise<void> {
    this.dirty = false;
    while (this.queue.length) {
      const op = this.queue[0];
      try {
        await this.send(op);
      } catch (e) {
        const retry = isRetryable(e);
        this.set({ error: message(e), retrying: retry });
        if (retry) this.scheduleRetry();
        return;
      }
      // Only drop the op if it was not replaced by a newer version while it was in flight.
      // It may no longer be first: records it does not depend on can be queued ahead of it.
      const sent = this.queue.indexOf(op);
      if (sent >= 0) this.queue.splice(sent, 1);
      this.writeQueue();
      this.attempt = 0;
      this.set({ error: null, retrying: false });
    }
  }

  private send(op: Op): Promise<void> {
    switch (op.kind) {
      case 'players': return this.remote.savePlayer(op.item);
      case 'boardGames': return this.remote.saveBoardGame(op.item);
      case 'nights': return this.remote.saveNight(op.item);
      case 'games': return this.remote.saveGame(op.item);
    }
  }

  private scheduleRetry() {
    if (this.timer) return;
    this.timer = true;
    const ms = this.delays[Math.min(this.attempt++, this.delays.length - 1)];
    this.schedule(() => {
      this.timer = false;
      void this.flush();
    }, ms);
  }

  private overlay(snap: Snapshot): Snapshot {
    const s: Snapshot = {
      players: [...snap.players],
      boardGames: [...snap.boardGames],
      nights: [...snap.nights],
      games: [...snap.games],
    };
    for (const op of this.queue) {
      const list = s[op.kind] as { id: string }[];
      const i = list.findIndex((x) => x.id === op.item.id);
      if (i >= 0) list[i] = op.item;
      else list.push(op.item);
    }
    return s;
  }

  private readQueue(): Op[] {
    try {
      const q = JSON.parse(this.store.getItem(this.key) ?? '[]');
      if (!Array.isArray(q)) return [];
      // Nights queued by an earlier version have no game pool yet.
      return (q as Op[]).map((op) => (op.kind === 'nights' ? { ...op, item: withNightDefaults(op.item) } : op));
    } catch {
      return [];
    }
  }

  private writeQueue() {
    try {
      this.store.setItem(this.key, JSON.stringify(this.queue));
    } catch {
      /* storage full or blocked: the queue still lives in memory for this session */
    }
  }
}
