# Working notes for AI assistants and contributors

- Read `docs/concept.md` and `docs/design-guidelines.md` before changing UI or the data model.
- Desktop landscape only. No responsive/mobile breakpoints, no touch-specific work.
- Colors: only theme tokens (`white`, `ink`, `brown`, `tint`, `tint-strong`). Never add colors.
- Keep `src/domain` free of React and browser APIs; add tests for rule changes (`npm test`).
- All persistence goes through `Repository` (`src/storage`). Components never touch `localStorage`.
- New dachshund art goes into `src/components/art/Dachshund.tsx`, simple line art, black outline, brown fill.
- Before finishing a change: `npm run typecheck && npm test && npm run build`.
