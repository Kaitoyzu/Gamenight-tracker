import { copy } from '@/copy';
import type { KeyValueStore } from './syncingRepository';

export const IMPORTED_MARK_SUFFIX = ':imported';

/**
 * One-time upload of data that an earlier version kept only in this browser's localStorage.
 * The import is an idempotent upsert, and the old data is kept (only marked as imported),
 * so there is no path where it gets lost.
 */
export async function importLegacyData(
  store: KeyValueStore,
  key: string,
  upload: (data: unknown) => Promise<void>,
): Promise<boolean> {
  const raw = store.getItem(key);
  if (!raw || store.getItem(key + IMPORTED_MARK_SUFFIX)) return false;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw Object.assign(new Error(copy.errors.legacyImport), { retryable: false });
  }
  await upload(data);
  store.setItem(key + IMPORTED_MARK_SUFFIX, new Date().toISOString());
  return true;
}
