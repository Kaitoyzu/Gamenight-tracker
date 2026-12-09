# ADR 0001: Persistent storage backend

- Status: proposed (implemented in the same PR, open for review)
- Date: 2026-12-08
- Issue: [#15](https://github.com/Kaitoyzu/Gamenight-tracker/issues/15)

## Context

All data currently lives in browser `localStorage`. Clearing browser data loses every night, and a
second browser or device sees nothing. The app already has a `Repository` interface
(`src/storage/repository.ts`) and a Postgres schema sketch, so the storage can be swapped without
touching components or `src/domain`.

What we actually need:

| Need | Implication |
| --- | --- |
| One device at the table, one person entering scores | No realtime, no concurrent-edit conflict handling |
| A handful of players, a few nights per month | Tiny data volume; any Postgres is far more than enough |
| Profile pictures later | Somewhere to keep small image files |
| Low maintenance, low or zero cost | Few moving parts, no paid tier, nothing that silently expires |
| Survives cleared browser data, works from a second device | Data must live on a server, not in the browser |
| Wi-Fi at the WG can drop mid-game | A failed save must not lose a score |

## Options

### A. Supabase (hosted Postgres + auth + storage)

- **Hosting/cost:** free tier is enough on volume, but free projects are **paused after 7 days without
  activity** and must be restored by hand in the dashboard. Game nights are not weekly, so this
  would bite. Paid tier is ~$25/month, out of proportion for this app.
- **Auth:** built in (row-level security). Without auth, the anon key in the bundle plus RLS policies
  "allow all" is equivalent to an open API anyway.
- **Avatars:** Supabase Storage, good fit.
- **Local dev:** Supabase CLI runs the whole stack (about ten containers) in Docker. Heavy.
- **Offline:** none built in; we would write the same retry/outbox logic ourselves.
- **Backup/export:** daily backups only on paid plans; `pg_dump` via connection string works.
- **Lock-in:** client code uses `supabase-js`; moving off means rewriting the repository.

### B. Small custom Node API + Postgres, self-hosted (Docker Compose)

- **Hosting/cost:** two containers (`db`, `app`) on a machine we already run (WG home server / NAS) or a
  ~€4/month VPS. No pausing, no external account.
- **Auth:** not needed in v1 (see below). The API is reached only on the home network/VPN, or behind
  a reverse proxy with basic auth, which the browser handles without any code.
- **Avatars:** a mounted volume served by the same API. Images are tiny.
- **Local dev:** `docker compose up -d db` + `npm run server` + `npm run dev`. One Postgres container.
- **Offline:** same outbox logic as A (we write it either way).
- **Backup/export:** `pg_dump` from the `db` container (cron), plus the in-app JSON export.
- **Cost of ownership:** ~250 lines of server code we own, two dependencies (`pg`, `tsx`).

### C. Other managed Postgres (Neon, Railway, Render, …) + small API

- Same API code as B, but the database is managed. Neon's free tier scales to zero and wakes on
  connect (fine for us); Railway/Render free tiers are limited or time-boxed.
- Still needs the API hosted *somewhere* (serverless function or small container), so we end up with
  two providers and two accounts instead of zero. Avatars need a third service (S3/R2) or the API host.
- Good fallback if self-hosting turns out to be a burden: the code from B runs unchanged against a
  Neon `DATABASE_URL`.

## Decision

**Option B: small custom Node API + Postgres, self-hosted with Docker Compose.**

It is the only option with no per-month cost, no inactivity pausing and no third-party account,
while staying plain Postgres (portable to option C by changing `DATABASE_URL`). The API is small
because the app's needs are small: load a snapshot, upsert four entity types, import, export.

### Details

- **Auth:** no accounts in v1. The app is used by one household on one screen; access control is the
  network (LAN/VPN) or reverse-proxy basic auth. Accounts can come with profiles later.
- **API shape:** `GET /api/snapshot`, idempotent `PUT /api/{players|board-games|nights|games}/:id`,
  `POST /api/import`, `GET /api/health`. IDs are generated in the browser, so every write is an upsert
  and retrying is always safe. In production the same server also serves the built frontend
  (one origin, no CORS).
- **Offline behaviour: online-first with a write outbox.** The app needs the server to *open*
  (load the snapshot). Every write is applied to the screen immediately and put into an outbox in
  `localStorage`; the outbox is sent to the server in order and retried with backoff and when the
  browser comes back online. A small status line shows unsaved changes, with a "Retry now" button.
  Full local-first sync is not worth it for a single-device app.
- **Schema/migrations:** numbered plain SQL files in `server/migrations/`, applied by a ~40 line runner
  (`npm run db:migrate`, also on server start) and tracked in `schema_migrations`. Future schema
  changes (e.g. `night_games` for the game pool) are new numbered files.
  IDs are `text`, not `uuid`: older browsers without `crypto.randomUUID` (or plain-HTTP origins on the
  LAN, which are not a secure context) produced non-UUID IDs, and those rows must import without loss.
  Board game names are not unique in the database (the app already de-duplicates case-insensitively);
  a unique constraint could permanently block an outbox entry.
- **Avatars (later):** `avatars` volume mounted into the `app` container, uploaded via the API,
  `players.avatar_url` points to it.
- **Migration of existing data:** on first start against the API, each browser uploads its old
  `localStorage` data once via `POST /api/import` (idempotent upsert) and marks it as imported. The
  original data is **kept**, not deleted. A JSON export file can be imported with `npm run import`.
- **Backup:** `pg_dump` (command in README) on a cron, plus the existing "Export history (JSON)" button,
  which now exports the server data.
- **Local development without a backend:** `VITE_STORAGE=local` keeps the old `localStorage`
  repository.

## Consequences

- We operate one small server and its database; backups are our job (documented, one cron line).
- The app does not start without the server reachable (it shows an error with a retry button).
- Moving to a managed Postgres later is a `DATABASE_URL` change; moving to Supabase would mean a new
  repository implementation, which the `Repository` boundary already allows.
