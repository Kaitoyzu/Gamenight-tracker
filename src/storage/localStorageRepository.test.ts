import { afterEach, describe, expect, it, vi } from 'vitest';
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
