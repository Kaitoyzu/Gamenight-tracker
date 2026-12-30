# Working notes for AI assistants and contributors

- Read `docs/concept.md` and `docs/design-guidelines.md` before changing UI or the data model.
- Desktop landscape only. No responsive/mobile breakpoints, no touch-specific work.
- Colors: only theme tokens (`white`, `ink`, `brown`, `tint`, `tint-strong`, `espresso` for the hover of
  primary buttons, `danger*` for delete buttons only). Never add colors.
- Custom texts live in `src/copy.ts`, screen-reader labels included; only generic words (Cancel, Close) stay in
  components. The user decides the wording. In texts a night is a "chase"; code and docs keep saying "night".
- Keep `src/domain` free of React and browser APIs; add tests for rule changes (`npm test`).
- All persistence goes through `Repository` (`src/storage`). Components never touch `localStorage`.
- Storage: Postgres via the API in `server/`, wrapped in an offline outbox (`SyncingRepository`).
  Writes are idempotent upserts by client-generated id; keep them that way so retries stay safe.
  Background: `docs/adr/0001-persistent-storage.md`.
- Schema changes: new numbered SQL file in `server/migrations/`, never edit an applied one.
- Without a database: `VITE_STORAGE=local` in `.env` uses the old localStorage repository.
- Dachshund art: illustrated pictures in `src/components/art/img/` (WebP, transparent background, about 3x the
  shown size), used only through `src/components/art/Dachshund.tsx`. Illustrations may have their own colors.
  Same look for every dog: chocolate and tan coat, black outline. The leaderboard dog is built from parts (`.dog` in
  `src/index.css`): the fur repeats at its natural size, never stretch a picture of fur.
  Full-size originals: `docs/External_Resources/Gemini assets/`.
- Buttons press like keys (`.btn`, `src/lib/press.ts`). Anything a button triggers waits for the spring-back:
  pop-ups use `useModalDialog`, screen changes use `ButtonLink` / `useButtonNavigate` (both in `src/`).
- Pop-ups share one look: `.popup` and `.popup-head` in `src/index.css`. Set only the width per pop-up.
- `.btn-lg` is only for the main action of a screen. No dachshund pictures on buttons, only small hints like the paw
  in the moon of "Enter the burrow" (`StartNightLink.tsx`).
- Keyboard focus: one `:focus-visible` rule in `src/index.css` covers everything. No focus styles per component.
- Before finishing a change: `npm run typecheck && npm test && npm run build`.
