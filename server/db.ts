import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import type { BoardGame, GamePlayed, Night, Player, Snapshot } from '../src/domain/types';

const MIGRATIONS_DIR = fileURLToPath(new URL('./migrations', import.meta.url));

export function createPool(connectionString = process.env.DATABASE_URL): pg.Pool {
  if (!connectionString) throw new Error('DATABASE_URL is not set (see .env.example)');
  return new pg.Pool({ connectionString, max: 5 });
}

type Q = pg.Pool | pg.PoolClient;

async function tx<T>(pool: pg.Pool, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('begin');
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Applies pending `server/migrations/NNN_*.sql` files in order, each in its own transaction. */
export async function migrate(pool: pg.Pool, log: (m: string) => void = console.log): Promise<string[]> {
  await pool.query(`create table if not exists schema_migrations (
    name text primary key, applied_at timestamptz not null default now())`);
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => /^\d+_.*\.sql$/.test(f)).sort();
  const applied: string[] = [];
  for (const name of files) {
    await tx(pool, async (c) => {
      // Lock so two starting servers cannot apply the same migration twice.
      await c.query('lock table schema_migrations in exclusive mode');
      const done = await c.query('select 1 from schema_migrations where name = $1', [name]);
      if (done.rowCount) return;
      await c.query(await readFile(`${MIGRATIONS_DIR}/${name}`, 'utf8'));
      await c.query('insert into schema_migrations (name) values ($1)', [name]);
      applied.push(name);
      log(`migration applied: ${name}`);
    });
  }
  return applied;
}

const ms = (d: Date | null): number | undefined => (d ? d.getTime() : undefined);

export async function loadSnapshot(db: Q): Promise<Snapshot> {
  const [players, boardGames, nights, nightPlayers, nightGames, games, scores] = await Promise.all([
    db.query('select id, name, avatar_url from players order by seq'),
    db.query('select id, name from board_games order by seq'),
    db.query('select id, name, location, started_at, ended_at from nights order by seq'),
    db.query('select night_id, player_id from night_players order by night_id, position'),
    db.query('select night_id, board_game_id from night_games order by night_id, position'),
    db.query('select id, night_id, board_game_id, played_at from games_played order by seq'),
    db.query('select game_id, player_id, points from game_scores'),
  ]);
  const playersByNight = new Map<string, string[]>();
  for (const r of nightPlayers.rows) {
    const l = playersByNight.get(r.night_id) ?? [];
    l.push(r.player_id);
    playersByNight.set(r.night_id, l);
  }
  const poolByNight = new Map<string, string[]>();
  for (const r of nightGames.rows) {
    const l = poolByNight.get(r.night_id) ?? [];
    l.push(r.board_game_id);
    poolByNight.set(r.night_id, l);
  }
  const scoresByGame = new Map<string, Record<string, number>>();
  for (const r of scores.rows) {
    const s = scoresByGame.get(r.game_id) ?? {};
    s[r.player_id] = r.points;
    scoresByGame.set(r.game_id, s);
  }
  return {
    players: players.rows.map((r): Player => ({ id: r.id, name: r.name, ...(r.avatar_url != null && { avatarUrl: r.avatar_url }) })),
    boardGames: boardGames.rows.map((r): BoardGame => ({ id: r.id, name: r.name })),
    nights: nights.rows.map((r): Night => {
      const endedAt = ms(r.ended_at);
      return {
        id: r.id,
        name: r.name,
        location: r.location,
        date: r.started_at.getTime(),
        ...(endedAt !== undefined && { endedAt }),
        playerIds: playersByNight.get(r.id) ?? [],
        gamePoolIds: poolByNight.get(r.id) ?? [],
      };
    }),
    games: games.rows.map((r): GamePlayed => ({
      id: r.id,
      nightId: r.night_id,
      boardGameId: r.board_game_id,
      playedAt: r.played_at.getTime(),
      scores: scoresByGame.get(r.id) ?? {},
    })),
  };
}

// All writes are upserts keyed by the client-generated id, so retries are always safe.

async function upsertPlayer(c: Q, p: Player) {
  await c.query(
    `insert into players (id, name, avatar_url) values ($1, $2, $3)
     on conflict (id) do update set name = excluded.name, avatar_url = excluded.avatar_url`,
    [p.id, p.name, p.avatarUrl ?? null],
  );
}

async function upsertBoardGame(c: Q, g: BoardGame) {
  await c.query(`insert into board_games (id, name) values ($1, $2) on conflict (id) do update set name = excluded.name`, [g.id, g.name]);
}

async function upsertNight(c: pg.PoolClient, n: Night) {
  await c.query(
    `insert into nights (id, name, location, started_at, ended_at) values ($1, $2, $3, $4, $5)
     on conflict (id) do update set name = excluded.name, location = excluded.location,
       started_at = excluded.started_at, ended_at = excluded.ended_at`,
    [n.id, n.name, n.location, new Date(n.date), n.endedAt === undefined ? null : new Date(n.endedAt)],
  );
  await c.query('delete from night_players where night_id = $1', [n.id]);
  if (n.playerIds.length) {
    await c.query(
      `insert into night_players (night_id, player_id, position)
       select $1, pid, ord - 1 from unnest($2::text[]) with ordinality as t(pid, ord)`,
      [n.id, n.playerIds],
    );
  }
  await c.query('delete from night_games where night_id = $1', [n.id]);
  if (n.gamePoolIds.length) {
    await c.query(
      `insert into night_games (night_id, board_game_id, position)
       select $1, gid, ord - 1 from unnest($2::text[]) with ordinality as t(gid, ord)`,
      [n.id, n.gamePoolIds],
    );
  }
}

async function upsertGame(c: pg.PoolClient, g: GamePlayed) {
  await c.query(
    `insert into games_played (id, night_id, board_game_id, played_at) values ($1, $2, $3, $4)
     on conflict (id) do update set night_id = excluded.night_id, board_game_id = excluded.board_game_id,
       played_at = excluded.played_at`,
    [g.id, g.nightId, g.boardGameId, new Date(g.playedAt)],
  );
  await c.query('delete from game_scores where game_id = $1', [g.id]);
  const entries = Object.entries(g.scores);
  if (entries.length) {
    await c.query(
      `insert into game_scores (game_id, player_id, points) select $1, pid, pts from unnest($2::text[], $3::int[]) as t(pid, pts)`,
      [g.id, entries.map((e) => e[0]), entries.map((e) => e[1])],
    );
  }
}

export const savePlayer = (pool: pg.Pool, p: Player) => upsertPlayer(pool, p);
export const saveBoardGame = (pool: pg.Pool, g: BoardGame) => upsertBoardGame(pool, g);
export const saveNight = (pool: pg.Pool, n: Night) => tx(pool, (c) => upsertNight(c, n));
export const saveGame = (pool: pg.Pool, g: GamePlayed) => tx(pool, (c) => upsertGame(c, g));

// Deletes are idempotent too: deleting something that is already gone is not an error.
// The foreign keys cascade: a night takes its players list and games with it, a game its scores.
export const deleteNight = (pool: pg.Pool, id: string) => pool.query('delete from nights where id = $1', [id]).then(() => {});
export const deleteGame = (pool: pg.Pool, id: string) => pool.query('delete from games_played where id = $1', [id]).then(() => {});

/** Upserts a whole snapshot in one transaction: all or nothing. */
export function importSnapshot(pool: pg.Pool, s: Snapshot) {
  return tx(pool, async (c) => {
    for (const p of s.players) await upsertPlayer(c, p);
    for (const g of s.boardGames) await upsertBoardGame(c, g);
    for (const n of s.nights) await upsertNight(c, n);
    for (const g of s.games) await upsertGame(c, g);
    return { players: s.players.length, boardGames: s.boardGames.length, nights: s.nights.length, games: s.games.length };
  });
}
