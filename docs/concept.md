PROJECT CONCEPT: DACHSHUND GAME NIGHT TRACKER
=============================================

Name: Boards & Burrows (was Long Boi Lounge until December 2026, the repository keeps that name)
In the texts of the app a night is a "chase"; this document and the code say "night". All texts: src/copy.ts


1. OVERVIEW
-----------
A simple app for tracking scores during board game nights. A group plays several
board games in one evening, records a result for each game, and the app keeps a
running leaderboard for the night. At the end there is a night summary, and over
time the app builds up history and stats.

This is a tracker only. There is no game logic and no realtime gameplay. The app
is mainly data entry, storage and statistics.

Platform: the app runs on a laptop or a designated screen (for example a laptop
or monitor next to the game table). Mobile support is neither needed nor wanted.
The design targets wide landscape screens only.


2. CORE CONCEPTS AND DATA MODEL
-------------------------------
- Player: name, avatar (guests can be added by just typing a name)
- Night: date, players, optional name/location, optional game pool (candidate games)
- Game played: which board game, which night, points per player
- Board game: name (v1 has no scoring types; placement and win/lose may follow later)


3. SCREENS
----------
First sketch (v1):
1. Home: a calm landing page in one centered column: dachshund, tracker name, "Enter the
   burrow". "Past chases" stands at the lower edge of the window, the list starts right below it.
   Sizes scale with the window width. No header line here,
   since the name is already on the page (issue #46).
   The history is a table with one line per night: a running night first and highlighted, then the
   newest first. It shows 10 finished nights, "Show all" opens the rest. A night without games has
   no winner and shows "No games" (issue #3).
2. Night in progress: the leaderboard fills the window, without a header line (issue #54). Below it one
   centered main button that draws the next game, and "Manually add game result" as a quiet link. The game
   history and the game stash start right below the window, a small arrow at its lower edge hints at them.
   Rows are never smaller than with five players; with more, the leaderboard gets longer than the window.
3. Add result: pick the game, then adjust points per player with a +/- control
   behind each player's name
4. Night summary: final standings, "winner of the night" moment

Later:
5. Profile / stats: per-player history (wins, best games, etc.)

No placeholders for later features: the UI only shows what works. The avatar slot in
the header was removed until profiles are built (issue #8), and so was the "now playing"
strip on the night-in-progress screen (Spotify is researched in `docs/spotify.md`).

Layout notes for a laptop / designated screen:
- Desktop landscape layout only, no responsive or mobile breakpoints.
- The night-in-progress screen doubles as the table display: the leaderboard is
  large and readable from a few meters away, with generous type sizes.
- Wide screens suit the horizontal dachshund bars well; use the full width.


Behaviour rules (decided in the review of PRs #18-#26, December 2026):
- One night in progress at a time. Starting a new night or reopening a finished
  one is blocked while another runs: "There is still a chase in progress, finish
  it to start a new one." The start page disables "Enter the burrow" and shows the
  reason below it; opening the new-night screen directly leads back there (issue #53).
- A new night starts with a name and a place filled in, both editable: weekday and time of day
  ("Friday evening chase") and "Dackel WG". Morning starts at 6:00, noon at 11:00, afternoon at 14:00,
  evening at 18:00; until 6:00 it counts as the evening before (issue #7).
- Editing: a faded pencil opens the edit screen of a night or a result. Deleting
  (night or result) and reopening a night happen only on those edit screens.
  Cancel on the edit-night screen goes home; saving goes back to a running night,
  or home for a finished one.
- Results of a finished night are not edited from the summary; reopen the night
  first (issue #30).
- Game pool: the wheel needs at least 2 unplayed games. With 1 left the button
  becomes "Start final game" (straight to the result screen, no wheel); with none
  left, or an empty pool, it is disabled and reads "No games left :(". A result can
  always be added by hand, for any game. A drawn game opens the result screen at once;
  it is not stored as a current game (issue #54). Pool entries whose game is missing show as
  "Unknown game" and are never spun or picked. Played games stay in the pool
  (issue #27).
- Teams: "Form packs" lives on the add-result screen. At least 3 players and at
  most players - 1 teams (no all-singles split). Names sit on the wheel in a
  shuffled order, so the next stop cannot be predicted. Teams are shown as a
  "Pack N" tag behind each name and never stored.
- Input limits: names, locations and game names up to 500 characters, scores
  between 0 and 1,000,000,000: no negative points (src/domain/limits.ts, shared
  with the server; issue #35).
- Dates: shown and typed as DD.MM.YYYY everywhere (e.g. 09.12.2026), without a
  weekday. The edit-night screen uses a text field for it, since the browser's
  date input follows the browser language (issue #29).
- Saving: changes the server refuses are listed in the status banner with the
  reason; "Retry now" sends them again, "Discard" drops them. The changes behind
  them are still saved.
- Hosting: laptop first (npm start / npm stop start and stop app and database
  together, app on http://127.0.0.1:8080). A server later needs authentication
  in front and HTTPS (README).

4. DESIGN GUIDELINES
--------------------
Fixed rules:
- Clean and minimal UI.
- Everything follows a dachshund theme.
- Maximum 3 colors: white background, black text, brown for highlights.
  One exception: brick red, used only for delete buttons. Illustrations (dachshunds,
  trophy) may have their own colors (issue #1).
- Dachshund icons/images are placed strategically, to keep the theme without
  cluttering the minimal look.

Design ideas within those rules (the theme leans on "the long body"):
- Leaderboard: each player is a dachshund whose body stretches horizontally in
  proportion to their points. The longest dog is winning. All dogs look the same;
  only the length differs, for now also for the leader (issue #1).
- Winner of the night: a dachshund with a trophy, drawn like a child's crayon picture.
- Empty states: a sleeping dachshund ("No games yet. Time to play!").
- Loading states: a sniffing dachshund.
- Dividers: a thin line with a tail and a nose at the ends.
- Avatars (later, with profiles): default dachshund silhouette; uploaded profile pics get a brown ring.
- Dachshund art: one illustrated dog, chocolate and tan with a black outline (issue #1).
- One clean typeface, generous whitespace.
- Rankings and states: use brown tints and black weight instead of adding new
  colors (e.g. for errors or success), to respect the 3-color limit.
- Scoring input: designed for mouse and keyboard. Number fields with keyboard
  entry and Tab/Enter navigation, plus clear +/- buttons for quick adjustments.
  Targets stay comfortably large because the screen may be viewed from a
  distance, but touch optimization is not a goal.


5. FUTURE FUNCTIONALITY (not part of the first sketch, but keep in mind)
------------------------------------------------------------------------
- Persistent user storage
- User profile picture
- Game in progress screen while a night is running
- Spotify API integration to show what music is playing during a night


6. TECH STACK OPTIONS
---------------------
Platform: desktop web app running in a browser on the laptop or designated
screen. No PWA, no native app and no mobile layout are required.

- Option A: Local-first web app (recommended for v1).
    Frontend: React + Vite or SvelteKit, with Tailwind. The three colors map
    neatly to Tailwind theme tokens. SvelteKit has less boilerplate and nice
    animations, React has the largest ecosystem.
    Storage: everything in the browser (IndexedDB, or localStorage for the very
    first sketch), no accounts. Works offline, which suits game nights in
    basements and cafes. Fits the single-device setup well.
- Option B: Web app with a backend.
    Same frontend, plus Supabase (Postgres, auth, file storage for profile
    pics). Worth it once data should survive across browsers or devices, or if
    profile pics and accounts become important. Realtime is not needed with a
    single shared screen.
- Option C: Desktop wrapper (Electron or Tauri) around the same web app.
    Only if a standalone, installable desktop app is wanted, with reliable file
    storage and a kiosk-style fullscreen mode. Optional, can be added later
    without changing the frontend.
- Not recommended: React Native / Expo and PWA-specific work (mobile is out of
  scope), Next.js (no need for server rendering or SEO), Firebase (similar to
  Supabase but NoSQL), custom Node + Postgres (most control, most work).

Spotify (later, researched in `docs/spotify.md`, implementation issue #24):
- Web API "currently playing" endpoint with OAuth (PKCE), polled every few
  seconds. Treat it as optional and build it last. Check Spotify's current
  developer-mode limits early, since apps in development mode can only serve a
  small allowlisted set of users until approved.

Current recommendation:
SvelteKit or React with Vite and Tailwind, local-first storage in the browser
for v1. Add Supabase later if cross-device persistence or profile pic uploads
require it, and consider Tauri/Electron only if a standalone desktop app is
wanted.


7. OPEN DECISIONS
-----------------
- Later scoring models: placement, co-op win/lose and teams, plus placement-based
  night points (e.g. 3/2/1 for 1st/2nd/3rd), since raw point totals are unfair
  across games with different scales. Not needed for v1.
- Guests: allow quick "just type a name" players so a night can start without
  signing up.
- Backup / export: with local-first storage, decide how history is protected
  against cleared browser data (e.g. JSON export/import).

Settled:
- One device, one person entering all scores, so accounts and realtime are not
  needed for v1.
- Scoring v1: manual points only. Each player has a +/- control behind their
  name, and points are added or subtracted by hand. No placement, co-op or team
  modes in v1.
- Night winner v1: the player with the most points in total across the night.


8. RISKS
--------
- Scoring model complexity is deferred by the points-only v1, but adding
  placement, co-op and teams later may force data model changes.
- Browser-only storage can be lost if the browser data is cleared; plan an
  export or a later backend.
- Spotify is the riskiest dependency because of API limits and policy changes.
  Keep it optional.
- The strict 3-color limit needs care for status and feedback states.


9. SUGGESTED NEXT STEPS
-----------------------
1. Build a clickable HTML prototype of the main screens (home, night in progress,
   leaderboard) in the three-color dachshund style, at laptop / widescreen size.
2. Confirm local-first storage for v1 and decide when a backend becomes necessary.