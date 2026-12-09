import { withNightDefaults, type BoardGame, type GamePlayed, type Night, type Player, type Snapshot } from '@/domain/types';
import type { Repository } from './repository';

/**
 * Online-first repository with a write outbox (docs/adr/0001-persistent-storage.md).
 *
 * Saves resolve as soon as the change is queued in local storage, so a dropped Wi-Fi never loses a
 * score. The queue is sent to the remote repository in order, with players and board games always
 * ahead of the nights and games that may reference them, and retried with backoff. Loading needs the remote; pending
 * changes are laid over the loaded snapshot so the screen always shows them.
 *
 * A change the server refuses (bad data, a record it points to is gone) would fail the same way
 * forever. It is moved to a separate "rejected" list, so the changes behind it still go through.
 * The user sees the rejected changes and can send them again or discard them.
 */

export type Change =
  | { kind: 'players'; item: Player }
  | { kind: 'boardGames'; item: BoardGame }
  | { kind: 'nights'; item: Night }
  | { kind: 'games'; item: GamePlayed }
  | { kind: 'deleteNight'; id: string }
  | { kind: 'deleteGame'; id: string };

export interface RejectedChange {
  key: string; // identifies the change, for discardRejected()
  change: Change;
  error: string; // why the server refused it
}

export interface SyncState {
  pending: number; // changes not yet confirmed by the server, rejected ones not included
  error: string | null; // last error, null when everything is fine
  retrying: boolean; // a retry is scheduled automatically
  rejected: RejectedChange[]; // refused by the server, waiting for the user to retry or discard
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface Options {
  key?: string;
  retryDelaysMs?: number[];
  /** Runs before every load, e.g. the one-time import of old localStorage data. */
  beforeLoad?: () => Promise<void>;
  schedule?: (fn: () => void, ms: number) => unknown;
}

const isRetryable = (e: unknown) => (e as { retryable?: boolean })?.retryable !== false;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const keyOf = (c: Change) => `${c.kind}:${'id' in c ? c.id : c.item.id}`;

export class SyncingRepository implements Repository {
  private queue: Change[];
  private rejected: RejectedChange[];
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
    // Nights stored by an earlier version have no game pool yet.
    const upgrade = (c: Change): Change => (c.kind === 'nights' ? { ...c, item: withNightDefaults(c.item) } : c);
    this.queue = this.read<Change>(this.key).map(upgrade);
    this.rejected = this.read<RejectedChange>(`${this.key}:rejected`).map((r) => ({ ...r, change: upgrade(r.change) }));
    this.state = { pending: this.queue.length, error: null, retrying: false, rejected: this.rejected };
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
    this.state = { ...this.state, ...patch, pending: this.queue.length, rejected: [...this.rejected] };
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
  deleteNight(id: string) { return this.enqueue({ kind: 'deleteNight', id }); }
  deleteGame(id: string) { return this.enqueue({ kind: 'deleteGame', id }); }

  async exportJson(): Promise<string> {
    return JSON.stringify(this.overlay(await this.remote.load()), null, 2);
  }

  /** Sends queued changes now, rejected ones included (e.g. "Retry now" button, browser came back online). */
  retryNow(): Promise<void> {
    this.attempt = 0;
    if (this.rejected.length) {
      // They were queued before everything still waiting, so they go first again.
      this.queue = [...this.rejected.map((r) => r.change), ...this.queue];
      this.rejected = [];
      this.persist();
      this.set({});
    }
    return this.flush();
  }

  /** Drops a rejected change for good. The screen should reload to show the server's version again. */
  discardRejected(key: string): void {
    this.rejected = this.rejected.filter((r) => r.key !== key);
    this.persist();
    this.set(this.rejected.length || this.queue.length ? {} : { error: null });
  }

  // --- outbox -----------------------------------------------------------------------------

  private async enqueue(change: Change): Promise<void> {
    const key = keyOf(change);
    if (change.kind === 'deleteNight' || change.kind === 'deleteGame') {
      // Saves of what is being deleted no longer need to reach the server.
      const gone = (c: Change) =>
        change.kind === 'deleteNight'
          ? (c.kind === 'nights' && c.item.id === change.id) || (c.kind === 'games' && c.item.nightId === change.id)
          : c.kind === 'games' && c.item.id === change.id;
      this.queue = this.queue.filter((c) => !gone(c));
      this.rejected = this.rejected.filter((r) => !gone(r.change));
    }
    // A newer version of a change replaces a rejected one: it may well fix what was refused.
    this.rejected = this.rejected.filter((r) => r.key !== key);
    // A newer version of the same record replaces the queued one in place. Keeping the original
    // position preserves the order records were created in, which the foreign keys rely on.
    const i = this.queue.findIndex((c) => keyOf(c) === key);
    if (i >= 0) this.queue[i] = change;
    else if (change.kind === 'players' || change.kind === 'boardGames') {
      // These reference nothing, and an already queued night may now point at them (game pool).
      const j = this.queue.findIndex((c) => c.kind === 'nights' || c.kind === 'games');
      this.queue.splice(j < 0 ? this.queue.length : j, 0, change);
    } else this.queue.push(change);
    this.persist();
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
      const change = this.queue[0];
      let rejectedWith: string | null = null;
      try {
        await this.send(change);
      } catch (e) {
        if (isRetryable(e)) {
          this.set({ error: message(e), retrying: true });
          this.scheduleRetry();
          return;
        }
        rejectedWith = message(e);
      }
      // While the change was in flight it may have been replaced by a newer version (send that
      // one next) or dropped by a delete (nothing left to do). It may also no longer be first:
      // records it does not depend on can be queued ahead of it. Only the change that was sent leaves.
      const sent = this.queue.indexOf(change);
      if (sent >= 0) {
        this.queue.splice(sent, 1);
        if (rejectedWith !== null) this.rejected.push({ key: keyOf(change), change, error: rejectedWith });
      }
      this.persist();
      this.attempt = 0;
      this.set(this.rejected.length ? { error: rejectedWith ?? this.state.error, retrying: false } : { error: null, retrying: false });
    }
  }

  private send(c: Change): Promise<void> {
    switch (c.kind) {
      case 'players': return this.remote.savePlayer(c.item);
      case 'boardGames': return this.remote.saveBoardGame(c.item);
      case 'nights': return this.remote.saveNight(c.item);
      case 'games': return this.remote.saveGame(c.item);
      case 'deleteNight': return this.remote.deleteNight(c.id);
      case 'deleteGame': return this.remote.deleteGame(c.id);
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

  /** The loaded snapshot with all unconfirmed changes applied, rejected ones first (they are older). */
  private overlay(snap: Snapshot): Snapshot {
    const s: Snapshot = {
      players: [...snap.players],
      boardGames: [...snap.boardGames],
      nights: [...snap.nights],
      games: [...snap.games],
    };
    for (const c of [...this.rejected.map((r) => r.change), ...this.queue]) {
      if (c.kind === 'deleteNight') {
        s.nights = s.nights.filter((n) => n.id !== c.id);
        s.games = s.games.filter((g) => g.nightId !== c.id);
      } else if (c.kind === 'deleteGame') {
        s.games = s.games.filter((g) => g.id !== c.id);
      } else {
        const list = s[c.kind] as { id: string }[];
        const i = list.findIndex((x) => x.id === c.item.id);
        if (i >= 0) list[i] = c.item;
        else list.push(c.item);
      }
    }
    return s;
  }

  private read<T>(key: string): T[] {
    try {
      const l = JSON.parse(this.store.getItem(key) ?? '[]');
      return Array.isArray(l) ? l : [];
    } catch {
      return [];
    }
  }

  private persist() {
    try {
      this.store.setItem(this.key, JSON.stringify(this.queue));
      this.store.setItem(`${this.key}:rejected`, JSON.stringify(this.rejected));
    } catch {
      /* storage full or blocked: the queue still lives in memory for this session */
    }
  }
}
