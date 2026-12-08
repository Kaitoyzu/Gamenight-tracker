import { describe, expect, it } from 'vitest';
import { emptySnapshot, type Snapshot } from '@/domain/types';
import type { Repository } from './repository';
import { SyncingRepository, type KeyValueStore } from './syncingRepository';
import { importLegacyData } from './legacyImport';

class MemStore implements KeyValueStore {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
}

/** In-memory "server" that can be switched offline or to rejecting writes. */
class FakeRemote implements Repository {
  snap: Snapshot = emptySnapshot();
  calls: string[] = [];
  offline = false;
  reject = false;
  private check() {
    if (this.offline) throw Object.assign(new Error('Server not reachable'), { retryable: true });
    if (this.reject) throw Object.assign(new Error('bad data'), { retryable: false });
  }
  private up<T extends { id: string }>(list: T[], x: T, name: string) {
    this.check();
    this.calls.push(`${name}:${x.id}`);
    const i = list.findIndex((y) => y.id === x.id);
    if (i >= 0) list[i] = x; else list.push(x);
  }
  async load() { this.check(); return structuredClone(this.snap); }
  async savePlayer(p: Snapshot['players'][number]) { this.up(this.snap.players, p, 'player'); }
  async saveBoardGame(g: Snapshot['boardGames'][number]) { this.up(this.snap.boardGames, g, 'boardGame'); }
  async saveNight(n: Snapshot['nights'][number]) { this.up(this.snap.nights, n, 'night'); }
  async saveGame(g: Snapshot['games'][number]) { this.up(this.snap.games, g, 'game'); }
  async exportJson() { return JSON.stringify(this.snap); }
}

const tick = () => new Promise((r) => setTimeout(r, 0));
const night = (id: string, endedAt?: number) => ({ id, name: '', location: '', date: 1, playerIds: ['p1'], gamePoolIds: [] as string[], ...(endedAt && { endedAt }) });

function setup() {
  const remote = new FakeRemote();
  const store = new MemStore();
  const timers: (() => void)[] = [];
  const make = () => new SyncingRepository(remote, store, { schedule: (fn) => timers.push(fn) });
  return { remote, store, timers, repo: make(), make };
}

describe('SyncingRepository', () => {
  it('sends saves to the remote in order', async () => {
    const { remote, repo } = setup();
    await repo.savePlayer({ id: 'p1', name: 'Anna' });
    await repo.saveNight(night('n1'));
    await tick();
    expect(remote.calls).toEqual(['player:p1', 'night:n1']);
    expect(repo.getState()).toEqual({ pending: 0, error: null, retrying: false });
  });

  it('keeps changes while offline, shows them on load, and retries', async () => {
    const { remote, repo, timers } = setup();
    remote.offline = true;
    await repo.savePlayer({ id: 'p1', name: 'Anna' });
    await tick();
    expect(repo.getState()).toMatchObject({ pending: 1, retrying: true, error: 'Server not reachable' });
    expect(timers).toHaveLength(1);

    remote.offline = false;
    expect((await repo.load()).players).toEqual([{ id: 'p1', name: 'Anna' }]);
    expect(remote.snap.players).toEqual([{ id: 'p1', name: 'Anna' }]);
    expect(repo.getState().pending).toBe(0);
  });

  it('survives a page reload with unsent changes (outbox is persisted)', async () => {
    const { remote, make } = setup();
    remote.offline = true;
    const first = make();
    await first.savePlayer({ id: 'p1', name: 'Anna' });
    await tick();

    remote.offline = false;
    const second = make(); // new page load
    expect(second.getState().pending).toBe(1);
    await second.load();
    expect(remote.snap.players.map((p) => p.id)).toEqual(['p1']);
  });

  it('replaces a queued record in place so references stay ordered', async () => {
    const { remote, repo } = setup();
    remote.offline = true;
    await repo.savePlayer({ id: 'p1', name: 'Anna' });
    await repo.saveNight(night('n1'));
    await repo.saveGame({ id: 'g1', nightId: 'n1', boardGameId: 'b', playedAt: 1, scores: { p1: 2 } });
    await repo.saveNight(night('n1', 5)); // finish night while still offline
    await tick();
    remote.offline = false;
    await repo.retryNow();
    expect(remote.calls).toEqual(['player:p1', 'night:n1', 'game:g1']);
    expect(remote.snap.nights[0].endedAt).toBe(5);
  });

  it('sends a board game before an already queued night whose pool now references it', async () => {
    const { remote, repo } = setup();
    remote.offline = true;
    await repo.saveNight(night('n1'));
    await tick();
    await repo.saveBoardGame({ id: 'b1', name: 'Catan' });
    await repo.saveNight({ ...night('n1'), gamePoolIds: ['b1'] });
    await tick();
    remote.offline = false;
    await repo.retryNow();
    expect(remote.calls).toEqual(['boardGame:b1', 'night:n1']);
    expect(repo.getState().pending).toBe(0);
  });

  it('gives nights queued by an earlier version an empty game pool', async () => {
    const { remote, store, make } = setup();
    const { gamePoolIds: _, ...old } = night('n1');
    store.setItem('long-boi-lounge:outbox', JSON.stringify([{ kind: 'nights', item: old }]));
    await make().load();
    expect(remote.snap.nights[0].gamePoolIds).toEqual([]);
  });

  it('does not drop a change the server rejects', async () => {
    const { remote, repo, timers } = setup();
    remote.reject = true;
    await repo.savePlayer({ id: 'p1', name: 'Anna' });
    await tick();
    expect(repo.getState()).toMatchObject({ pending: 1, retrying: false, error: 'bad data' });
    expect(timers).toHaveLength(0);
    remote.reject = false;
    await repo.retryNow();
    expect(repo.getState()).toMatchObject({ pending: 0, error: null });
  });

  it('fails load when the server is unreachable', async () => {
    const { remote, repo } = setup();
    remote.offline = true;
    await expect(repo.load()).rejects.toThrow('Server not reachable');
  });
});

describe('importLegacyData', () => {
  const legacy = JSON.stringify({ version: 1, data: { players: [{ id: 'p1', name: 'Anna' }] } });

  it('uploads once, marks as imported and keeps the original data', async () => {
    const store = new MemStore();
    store.setItem('k', legacy);
    const uploads: unknown[] = [];
    const upload = async (d: unknown) => { uploads.push(d); };
    expect(await importLegacyData(store, 'k', upload)).toBe(true);
    expect(await importLegacyData(store, 'k', upload)).toBe(false);
    expect(uploads).toHaveLength(1);
    expect(store.getItem('k')).toBe(legacy);
  });

  it('does not mark as imported when the upload fails', async () => {
    const store = new MemStore();
    store.setItem('k', legacy);
    await expect(importLegacyData(store, 'k', async () => { throw new Error('offline'); })).rejects.toThrow();
    expect(store.getItem('k:imported')).toBeNull();
  });

  it('does nothing without old data', async () => {
    expect(await importLegacyData(new MemStore(), 'k', async () => {})).toBe(false);
  });
});
