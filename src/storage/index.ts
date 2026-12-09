import { ApiRepository } from './apiRepository';
import { importLegacyData } from './legacyImport';
import { LOCAL_STORAGE_KEY, LocalStorageRepository } from './localStorageRepository';
import type { Repository } from './repository';
import { SyncingRepository, type RejectedChange, type SyncState } from './syncingRepository';

export type { RejectedChange, SyncState };

/** Sync status source for the UI; null when storage is local-only. */
export interface SyncStatus {
  getState(): SyncState;
  subscribe(fn: (s: SyncState) => void): () => void;
  retryNow(): Promise<void>;
  discardRejected(key: string): void;
}

function create(): { repository: Repository; sync: SyncStatus | null } {
  // VITE_STORAGE=local keeps everything in this browser (UI work without a backend).
  if (import.meta.env.VITE_STORAGE === 'local') return { repository: new LocalStorageRepository(), sync: null };

  const api = new ApiRepository();
  const repo = new SyncingRepository(api, localStorage, {
    beforeLoad: () => importLegacyData(localStorage, LOCAL_STORAGE_KEY, (d) => api.importSnapshot(d)).then(() => {}),
  });
  window.addEventListener('online', () => void repo.retryNow());
  return { repository: repo, sync: repo };
}

// Single switch point for persistence.
export const { repository, sync } = create();
