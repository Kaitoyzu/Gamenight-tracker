# Long Boi Lounge

Board-game night tracker with a dachshund theme. Players, games and points go in; a leaderboard of
stretching dachshunds, a winner of the night and a history come out. Tracker only: no game logic,
no realtime. Desktop landscape only (laptop or a screen next to the table).

## Stack
React 19 · Vite · TypeScript · Tailwind CSS v4 · React Router · Vitest.
Data lives in Postgres behind a small Node API (`server/`), reached through a repository
interface. Why: [ADR 0001](docs/adr/0001-persistent-storage.md).

## Running it for game night (laptop)
Needs Docker (with Docker Compose). The app and its Postgres database run as two containers
on this laptop.

**First time:**
```bash
cp .env.example .env     # then set POSTGRES_PASSWORD (any long random string)
npm start                # builds and starts app + database
```
Then open **http://127.0.0.1:8080**.

**Every game night:**
```bash
npm start   # starts the database and the app together
npm stop    # stops both; all data is kept
```
The database only runs while the app runs: `npm start` starts both, `npm stop` stops both, and
nothing starts on its own after a reboot. The app is only reachable from this laptop.

**Changing the database password later:** Postgres only reads `POSTGRES_PASSWORD` when the database
volume is first created; changing `.env` afterwards does not change it. With real data, change it inside
the database and then in `.env` (`POSTGRES_PASSWORD` and `DATABASE_URL`), then `npm stop && npm start`:
```bash
docker compose exec db psql -U gamenight -d gamenight -c "ALTER USER gamenight PASSWORD 'new-password';"
```
Use a strong password before moving to a server.

> **Never run `docker compose down -v`.** The `-v` deletes the database volume, i.e. all nights
> and scores. `npm stop` (or `docker compose down` without `-v`) keeps the data.

**Saving and offline:** every change shows up immediately and is queued in the browser, then sent
to the server. If the connection drops, a status line says how many changes are not saved yet; they
are retried automatically (and with "Retry now"), also after reloading the page. If the server
refuses a change, it is listed in that status line with the reason: "Retry now" sends it again,
"Discard" drops it. The changes behind it are saved normally. The app needs the server to open.

**Backups** (while the app is running):
```bash
docker compose exec -T db pg_dump -U gamenight gamenight > backup-$(date +%F).sql
docker compose exec -T db psql -U gamenight gamenight < backup.sql    # restore into an empty database
```
"Export history (JSON)" on the home screen also downloads everything.

**Moving old data over:** the first time a browser that still has data from the
localStorage-only version opens the app, it uploads that data once (safe to repeat, nothing is
overwritten except the same records). The old browser data is kept, only marked as imported.
A downloaded "Export history (JSON)" file can be imported with `npm run import -- file.json`
(run with `DATABASE_URL` pointing at the database).

### Moving to a server later
1. On the laptop: `npm start`, then make a backup with `pg_dump` (above).
2. On the server: copy the repository and `.env`, and set in `.env`:
   `APP_BIND=0.0.0.0` (reachable from the network) and `RESTART=unless-stopped` (starts on boot).
3. `npm start` on the server, then restore the backup with `psql` (above).
4. **Before it is reachable from the network**, put authentication in front (e.g. a reverse proxy
   with basic auth). There are no accounts, and `POST /api/import` can overwrite data for anyone
   who can reach the server. Use HTTPS there (needed for Spotify too).

## Development
Needs Node 22+ and Docker.
```bash
npm install
cp .env.example .env           # set POSTGRES_PASSWORD and the same password in DATABASE_URL
docker compose up -d db        # only Postgres, on 127.0.0.1:5432 (npm stop stops it again)
npm run server                 # API on :3001, applies migrations on start
npm run dev                    # http://localhost:5173, proxies /api to the server
```
Only working on the UI? Put `VITE_STORAGE=local` in `.env` and skip the database: data then stays
in the browser's `localStorage` like before.

```bash
npm run build      # typecheck + production build into dist/
npm test           # unit tests (scoring, outbox, API validation)
npm run typecheck  # frontend + server
npm run db:migrate # apply pending migrations from server/migrations/
npm run import -- history.json   # import a JSON export (or a raw localStorage value)
```

## Environment variables
See `.env.example`. No secrets are committed; `.env` is git-ignored.

| Variable | Used by | Meaning |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | docker compose | Database password |
| `APP_PORT`, `DB_PORT` | docker compose | Host ports (default 8080, 5432 on localhost only) |
| `APP_BIND` | docker compose | Address the app listens on (default `127.0.0.1`, server: `0.0.0.0`) |
| `RESTART` | docker compose | Restart policy (default `no`, server: `unless-stopped`) |
| `DATABASE_URL` | server, migrate, import | Postgres connection string |
| `PORT` | server | API port (default 3001) |
| `STATIC_DIR` | server | Also serve the built frontend from this folder |
| `VITE_STORAGE` | frontend build | `local` = browser-only storage, anything else = API |

## Structure
```
src/
  domain/       Pure types + scoring rules (no React, no browser APIs). Unit-tested.
  storage/      Repository interface; API repository with offline outbox; localStorage repository.
  data/         DataProvider (app state + actions) and useNight hook.
  components/   Reusable UI; components/art/ holds all dachshund SVGs.
  pages/        One file per route (Home, NewNight, Night, AddResult, Summary).
  lib/          Small helpers (ids, dates, download).
server/       Node API over Postgres (no framework), migrations/ with numbered SQL files.
docs/           Concept, design guidelines, future functionality, adr/ (decisions).
```

## Editing results
Every result can be edited or deleted from the game list, also on finished nights; standings and
winner are derived from the results, so they follow. Changing the game name moves that result to the
board game with that name (created if new) and never renames one for other nights. Board games that
no result uses any more are kept on purpose: they feed the name suggestions.

## Design rules (see docs/design-guidelines.md)
Exactly three colors: white background, black text, brown for highlights. This is enforced in
`src/index.css`: the default Tailwind palette is removed, only `white`, `ink`, `brown`, `tint` and
`tint-strong` (tints of the brown) exist. Use tints and font weight for states instead of new colors.

## Changing the schema
Add a new numbered file in `server/migrations/` (e.g. `003_avatars.sql`); never edit an applied
one. It runs on the next server start or `npm run db:migrate`. Update `server/db.ts` and
`src/domain/types.ts` alongside.

## Roadmap
Placeholder already in the layout: avatar slot (header).
Next: profile picture (stored next to the API, see ADR 0001), game-in-progress screen, player stats page,
Spotify integration (last, optional; research in `docs/spotify.md`, issue #24), placement/co-op scoring
models. Details in `docs/`.
