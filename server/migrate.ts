// npm run db:migrate — applies pending SQL migrations from server/migrations.
import { createPool, migrate } from './db';

const pool = createPool();
const applied = await migrate(pool);
console.log(applied.length ? `${applied.length} migration(s) applied` : 'database is up to date');
await pool.end();
