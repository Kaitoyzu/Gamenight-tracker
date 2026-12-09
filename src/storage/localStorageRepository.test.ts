import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCAL_STORAGE_KEY, LocalStorageRepository } from './localStorageRepository';

describe('LocalStorageRepository', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('gives nights stored before the game pool an empty one', async () => {
    const old = { id: 'n', name: '', location: '', date: 1, playerIds: [] };
    const raw = JSON.stringify({ version: 1, data: { nights: [old] } });
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === LOCAL_STORAGE_KEY ? raw : null), setItem: () => {} });
    expect((await new LocalStorageRepository().load()).nights).toEqual([{ ...old, gamePoolIds: [] }]);
  });
});

describe('LocalStorageRepository deletes', () => {
  let store: Record<string, string>;
  beforeEach(() => {
    store = {};
    vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } });
  });
  afterEach(() => vi.unstubAllGlobals());

  const seed = async (repo: LocalStorageRepository) => {
    await repo.savePlayer({ id: 'p', name: 'Anna' });
    await repo.saveBoardGame({ id: 'bg', name: 'Catan' });
    for (const id of ['n1', 'n2']) await repo.saveNight({ id, name: id, location: '', date: 1, playerIds: ['p'], gamePoolIds: [] });
    await repo.saveGame({ id: 'g1', nightId: 'n1', boardGameId: 'bg', playedAt: 1, scores: { p: 1 } });
    await repo.saveGame({ id: 'g2', nightId: 'n1', boardGameId: 'bg', playedAt: 2, scores: { p: 2 } });
    await repo.saveGame({ id: 'g3', nightId: 'n2', boardGameId: 'bg', playedAt: 3, scores: { p: 3 } });
  };

  it('deletes a night with its games but keeps players and board games', async () => {
    const repo = new LocalStorageRepository();
    await seed(repo);
    await repo.deleteNight('n1');
    const s = await new LocalStorageRepository().load(); // re-read from storage
    expect(s.nights.map((n) => n.id)).toEqual(['n2']);
    expect(s.games.map((g) => g.id)).toEqual(['g3']);
    expect(s.players).toHaveLength(1);
    expect(s.boardGames).toHaveLength(1);
  });

  it('deletes a single game', async () => {
    const repo = new LocalStorageRepository();
    await seed(repo);
    await repo.deleteGame('g2');
    expect((await repo.load()).games.map((g) => g.id)).toEqual(['g1', 'g3']);
  });
});
