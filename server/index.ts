// Small JSON API over Postgres. In production it also serves the built frontend (dist/),
// so app and API share one origin. See docs/adr/0001-persistent-storage.md.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import * as db from './db';
import { parseBoardGame, parseGame, parseId, parseNight, parsePlayer, parseSnapshot, ValidationError } from './validate';

const PORT = Number(process.env.PORT ?? 3001);
const STATIC_DIR = process.env.STATIC_DIR ? resolve(process.env.STATIC_DIR) : null;
const MAX_BODY = 5 * 1024 * 1024;

const pool = db.createPool();

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function send(res: ServerResponse, status: number, body?: unknown) {
  const json = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(json);
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'request body too large');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'invalid JSON');
  }
}

const upserts = {
  players: [parsePlayer, db.savePlayer],
  'board-games': [parseBoardGame, db.saveBoardGame],
  nights: [parseNight, db.saveNight],
  games: [parseGame, db.saveGame],
} as const;

async function api(req: IncomingMessage, res: ServerResponse, path: string) {
  const method = req.method ?? 'GET';
  if (method === 'GET' && path === '/api/health') {
    await pool.query('select 1');
    return send(res, 200, { ok: true });
  }
  if (method === 'GET' && path === '/api/snapshot') return send(res, 200, await db.loadSnapshot(pool));
  if (method === 'POST' && path === '/api/import') {
    return send(res, 200, await db.importSnapshot(pool, parseSnapshot(await readJson(req))));
  }
  const m = /^\/api\/(players|board-games|nights|games)\/([^/]+)$/.exec(path);
  if (m && method === 'PUT') {
    const [parse, save] = upserts[m[1] as keyof typeof upserts];
    const item = parse(await readJson(req));
    if (item.id !== decodeURIComponent(m[2])) throw new HttpError(400, 'id in path and body differ');
    await (save as (p: typeof pool, x: typeof item) => Promise<void>)(pool, item);
    return send(res, 204);
  }
  const del = /^\/api\/(nights|games)\/([^/]+)$/.exec(path);
  if (del && method === 'DELETE') {
    const id = parseId(decodeURIComponent(del[2]));
    await (del[1] === 'nights' ? db.deleteNight : db.deleteGame)(pool, id);
    return send(res, 204);
  }
  throw new HttpError(404, 'not found');
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json',
};

async function serveStatic(res: ServerResponse, path: string) {
  if (!STATIC_DIR) throw new HttpError(404, 'not found');
  let file = normalize(join(STATIC_DIR, decodeURIComponent(path)));
  if (!file.startsWith(STATIC_DIR + sep) && file !== STATIC_DIR) throw new HttpError(404, 'not found');
  const s = await stat(file).catch(() => null);
  // Client-side routes (/night/:id, …) fall back to index.html.
  if (!s?.isFile()) file = join(STATIC_DIR, 'index.html');
  const type = MIME[extname(file)] ?? 'application/octet-stream';
  const cache = file.includes(`${STATIC_DIR}/assets/`) ? 'public, max-age=31536000, immutable' : 'no-cache';
  res.writeHead(200, { 'content-type': type, 'cache-control': cache });
  createReadStream(file).pipe(res);
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://x').pathname;
  try {
    if (path.startsWith('/api/')) await api(req, res, path);
    else await serveStatic(res, path);
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message });
    // decodeURIComponent on a malformed path such as /%E0%A4%A
    if (e instanceof URIError) return send(res, 404, { error: 'not found' });
    if (e instanceof ValidationError) return send(res, 422, { error: e.message });
    const code = (e as { code?: string }).code;
    // Foreign key violation: referenced player/night/board game does not exist.
    if (code === '23503') return send(res, 422, { error: 'referenced record does not exist' });
    console.error(e);
    send(res, 500, { error: 'internal error' });
  }
});

await db.migrate(pool);
server.listen(PORT, () => console.log(`api listening on :${PORT}${STATIC_DIR ? `, serving ${STATIC_DIR}` : ''}`));

const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
