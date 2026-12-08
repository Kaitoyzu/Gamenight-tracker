# Long Boi Lounge

Board-game night tracker with a dachshund theme. Players, games and points go in; a leaderboard of
stretching dachshunds, a winner of the night and a history come out. Tracker only: no game logic,
no realtime. Desktop landscape only (laptop or a screen next to the table).

## Stack
React 19 · Vite · TypeScript · Tailwind CSS v4 · React Router · Vitest.
Data lives in Postgres behind a small Node API (`server/`), reached through a repository
interface. Why: [ADR 0001](docs/adr/0001-persistent-storage.md).

## Getting started
Needs Node 22+ and Docker.
```bash
npm install
cp env.example .env            # set POSTGRES_PASSWORD and the same password in DATABASE_URL
docker compose up -d db        # Postgres on 127.0.0.1:5432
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
See `env.example`. No secrets are committed; `.env` is git-ignored.

| Variable | Used by | Meaning |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | docker compose | Database password |
| `APP_PORT`, `DB_PORT` | docker compose | Host ports (default 8080, 5432 on localhost only) |
| `DATABASE_URL` | server, migrate, import | Postgres connection string |
| `PORT` | server | API port (default 3001) |
| `STATIC_DIR` | server | Also serve the built frontend from this folder |
| `VITE_STORAGE` | frontend build | `local` = browser-only storage, anything else = API |

## Running it for game night
```bash
cp env.example .env && $EDITOR .env
docker compose up -d --build   # app + API + Postgres on http://<host>:8080
```
There are no accounts: keep it on the home network/VPN, or put it behind a reverse proxy with
basic auth. Data survives cleared browsers and is the same on every device.

**Saving and offline:** every change shows up immediately and is queued in the browser, then sent
to the server. If the Wi-Fi drops, a status line says how many changes are not saved yet; they are
retried automatically (and with "Retry now"), also after reloading the page. The app needs the
server to open.

**Moving old data over:** the first time a browser that still has data from the
localStorage-only version opens the app, it uploads that data once (safe to repeat, nothing is
overwritten except the same records). The old browser data is kept, only marked as imported.
A downloaded "Export history (JSON)" file can be imported with `npm run import -- file.json`
(run with `DATABASE_URL` pointing at the database).

**Backups:**
```bash
docker compose exec -T db pg_dump -U gamenight gamenight > backup-$(date +%F).sql   # e.g. nightly cron
docker compose exec -T db psql -U gamenight gamenight < backup.sql                  # restore into an empty db
```
"Export history (JSON)" on the home screen still works and now exports the server data.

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

## Design rules (see docs/design-guidelines.md)
Exactly three colors: white background, black text, brown for highlights. This is enforced in
`src/index.css`: the default Tailwind palette is removed, only `white`, `ink`, `brown`, `tint` and
`tint-strong` (tints of the brown) exist. Use tints and font weight for states instead of new colors.

## Changing the schema
Add a new numbered file in `server/migrations/` (e.g. `002_night_games.sql`); never edit an applied
one. It runs on the next server start or `npm run db:migrate`. Update `server/db.ts` and
`src/domain/types.ts` alongside.

## Roadmap
Placeholders already in the layout: avatar slot (header) and "now playing" strip (night screen).
Next: profile picture (stored next to the API, see ADR 0001), game-in-progress screen, player stats page,
Spotify integration (last, optional), placement/co-op scoring models. Details in `docs/`.
