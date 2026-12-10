// npm run import -- <file.json>
// Imports a JSON export ("Export history (JSON)" button) or a raw localStorage value
// ({ version, data }) into the database. Idempotent: existing rows with the same id are updated.
import { readFile } from 'node:fs/promises';
import { createPool, importSnapshot, migrate } from './db';
import { parseSnapshot } from './validate';

const file = process.argv[2];
if (!file) {
  console.error('usage: npm run import -- <file.json>');
  process.exit(1);
}
const snapshot = parseSnapshot(JSON.parse(await readFile(file, 'utf8')));
const pool = createPool();
await migrate(pool);
console.log('imported', await importSnapshot(pool, snapshot));
await pool.end();
