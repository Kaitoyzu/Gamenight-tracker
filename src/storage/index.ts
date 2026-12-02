import { LocalStorageRepository } from './localStorageRepository';
import type { Repository } from './repository';

// Single switch point: replace with an API-backed repository for Postgres.
export const repository: Repository = new LocalStorageRepository();
