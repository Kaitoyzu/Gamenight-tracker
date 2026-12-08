/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `api` (default): Postgres-backed server. `local`: browser localStorage only. */
  readonly VITE_STORAGE?: 'api' | 'local';
}
