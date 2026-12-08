# Long Boi Lounge

Board-game night tracker with a dachshund theme. Players, games and points go in; a leaderboard of
stretching dachshunds, a winner of the night and a history come out. Tracker only: no game logic,
no realtime. Desktop landscape only (laptop or a screen next to the table).

## Stack
React 19 · Vite · TypeScript · Tailwind CSS v4 · React Router · Vitest.
Storage is local-first (browser `localStorage`) behind a repository interface.

## Getting started
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm test           # unit tests (scoring)
npm run typecheck
```

## Structure
```
src/
  domain/       Pure types + scoring rules (no React, no browser APIs). Unit-tested.
  storage/      Repository interface + localStorage implementation. Swap point for Postgres.
  data/         DataProvider (app state + actions) and useNight hook.
  components/   Reusable UI; components/art/ holds all dachshund SVGs.
  pages/        One file per route (Home, NewNight, Night, AddResult, Summary).
  lib/          Small helpers (ids, dates, download).
docs/           Concept, design guidelines, future functionality, Postgres schema sketch.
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

## Moving to Postgres later
1. Implement `Repository` (`src/storage/repository.ts`) as e.g. `ApiRepository` talking to a backend.
2. Switch the export in `src/storage/index.ts`. Components and domain code stay untouched.
3. Schema sketch: `docs/postgres-schema.sql`. Until then, use "Export history (JSON)" on the home
   screen as a backup against cleared browser data.

## Roadmap
Placeholders already in the layout: avatar slot (header) and "now playing" strip (night screen).
Next: persistent storage backend, profile picture, game-in-progress screen, player stats page,
Spotify integration (last, optional), placement/co-op scoring models. Details in `docs/`.
