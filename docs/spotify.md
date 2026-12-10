# Spotify "now playing": research

Issue [#11](https://github.com/Kaitoyzu/Gamenight-tracker/issues/11). Sources checked 2026-12-08. Spotify
changes these rules often, so re-check them before building.

## Status (2026-12-10)

- Research done, recommendation below. Implementation is not started: [#24](https://github.com/Kaitoyzu/Gamenight-tracker/issues/24).
- The placeholder "now playing" strip (`src/components/NowPlayingStrip.tsx`) was **removed** from the night
  screen. #24 has to add the strip back to `src/pages/NightPage.tsx`; nothing else depends on it.
- The app now runs on the laptop at `http://127.0.0.1:8080` (see the README), which Spotify accepts as a
  redirect URI. Moving to a server later needs HTTPS (see [Redirect URI](#redirect-uri)).

## Recommendation: GO, as a small optional feature

The strip only needs **one** Spotify account (the one playing the music), so the strict limits on
unapproved apps do not hurt us. No backend is needed.

Conditions. If one fails, don't build it:

1. The owner of the Spotify developer app has **Premium**, and keeps it.
2. The table laptop opens the app via `http://127.0.0.1:<port>` or HTTPS (see [Redirect URI](#redirect-uri)).
3. We accept logging in again every 6 months, and that Spotify may tighten the rules further.

**Effort:** 2–3 days, plus about half a day if HTTPS has to be set up.
**Next step:** [#24](https://github.com/Kaitoyzu/Gamenight-tracker/issues/24).

## Endpoint and scope

Use [`GET /me/player/currently-playing`](https://developer.spotify.com/documentation/web-api/reference/get-the-users-currently-playing-track)
with `additional_types=track,episode` and the single scope
[`user-read-currently-playing`](https://developer.spotify.com/documentation/web-api/concepts/scopes).

[`GET /me/player`](https://developer.spotify.com/documentation/web-api/reference/get-information-about-the-users-current-playback)
also returns the device, but needs the broader `user-read-playback-state`. We don't need it.

Both are on the list of endpoints
[still available in development mode](https://developer.spotify.com/documentation/web-api/references/changes/february-2026).

## Auth flow

[Authorization Code with PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow),
entirely in the browser, with no client secret:

1. Generate a code verifier (43–128 characters) and its SHA-256 challenge. Keep the verifier and a random
   `state` in `sessionStorage`.
2. Redirect to `https://accounts.spotify.com/authorize` (`response_type=code`, `code_challenge_method=S256`).
3. On `/callback`, check `state`, then POST the code and verifier to `https://accounts.spotify.com/api/token`.

### Redirect URI

[Rules](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri):

- HTTPS, except for loopback IP addresses, where HTTP is allowed (`http://127.0.0.1:PORT/callback`).
- `localhost` is **not** allowed.
- The URI must match the registered one exactly.

What this means for us:

| How the app is opened | Works? |
| --- | --- |
| `http://127.0.0.1:5173` (dev) or `:8080` (app running on the laptop itself) | Yes |
| `http://localhost:…` | No: redirect to `127.0.0.1` instead, and start the login from there |
| `http://<home-server>:8080` over the LAN | **No** |
| `https://<name>` through a reverse proxy | Yes |

The LAN case matters for the Docker Compose setup from
[PR #18](https://github.com/Kaitoyzu/Gamenight-tracker/pull/18). On the laptop it binds to `127.0.0.1:8080`
by default, which works; once it is served to the network (`APP_BIND=0.0.0.0`) it is plain HTTP. Besides the
redirect rule, browsers only offer `crypto.subtle` (needed for the PKCE challenge) in a
[secure context](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts). A server install
therefore needs HTTPS (for example Caddy or Tailscale Serve). In development, check that Vite actually
listens on `127.0.0.1` (`npm run dev -- --host 127.0.0.1`).

## Developer mode and extended access

[Development mode](https://developer.spotify.com/documentation/web-api/concepts/quota-modes):

- The app owner needs Premium. If it lapses, the app
  [stops working](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide).
- At most **5 users**, each added to an allowlist by hand. Others get `403`.
- Up to [25 client IDs per developer](https://developer.spotify.com/documentation/web-api/references/changes/july-2026),
  sharing one quota.
- Spotify [describes it](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security)
  as meant for learning, experiments and non-commercial personal projects. That is us.

[Extended quota mode](https://developer.spotify.com/documentation/web-api/concepts/quota-modes) is **out of
reach**: organisations only, a registered business, a launched service and at least 250,000 monthly active
users, with a review of up to six weeks. Plan to stay in development mode.

## Polling and rate limits

Spotify counts calls in a
[rolling 30-second window](https://developer.spotify.com/documentation/web-api/concepts/rate-limits) and
publishes **no numbers**. Development mode also has quotas, also unpublished; exceeding one returns `429`
with `reason: QUOTA_EXCEEDED`.

Proposal (our choice, not a Spotify rule):

- Poll every **10 s**, plus once just after the current track should end (`duration_ms - progress_ms`).
- Pause while the tab is hidden; slow to 30 s when nothing is playing.
- On `429`, wait for `Retry-After`. If it is missing, back off exponentially.

That is about 2,000 requests in a five-hour night.

### What the strip should show

Handle every row defensively. The
[endpoint reference](https://developer.spotify.com/documentation/web-api/reference/get-the-users-currently-playing-track)
says little about the edge cases.

| Case | Response | Strip |
| --- | --- | --- |
| Track playing | `currently_playing_type: "track"`, `item` set | Title and artists |
| Paused | `is_playing: false` | "Paused", with the title |
| Nothing playing | Expect `204` with no body (documented for `/me/player`, not listed for this endpoint), or `item: null` | "Nothing playing" |
| Ad (free account) | `currently_playing_type: "ad"`; don't rely on `item` | "Ad break" |
| Podcast | `"episode"` | Episode and show name |
| Local file | Expect `is_local: true`, `id: null`, no link ([documented for playlists](https://developer.spotify.com/documentation/web-api/concepts/playlists), not for the player) | Title and artist, no link |
| Unknown, or private session | Not documented; assume `"unknown"`, `204` or `item: null` | "Nothing playing" |
| `401` | Access token expired | Refresh once, then retry |
| `403` | Not on the allowlist, or the owner's Premium lapsed | "Spotify unavailable" |
| Offline or `5xx` | | "Spotify unavailable", retry with backoff |

## Token storage and refresh

[No backend is needed](https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens):

- Access tokens last 1 hour. Refresh with `grant_type=refresh_token`, the refresh token and `client_id`.
- A response may contain a new refresh token. Store it if so, otherwise keep the old one.
- Refresh tokens **expire 6 months after the login**; refreshing does not extend this. On `invalid_grant`,
  delete the tokens and show "Connect Spotify" again.

Store the tokens in `localStorage` through a small module in `src/spotify/`. This is deliberately **not**
the `Repository`: tokens must never reach the database or the JSON export. Components still don't touch
`localStorage` directly. Any script running on our page could read the tokens; with a read-only scope, no
third-party scripts and a home setup, we accept that. A backend would not remove the need to protect the
app, and PR #18's API has no accounts.

## Rules that affect the design

- [Attribution](https://developer.spotify.com/documentation/design): show the Spotify logo next to the
  metadata and link back to the track. The **black** logo is allowed on light backgrounds, so the
  three-color rule holds. Minimum sizes: 70px wide for the full logo, 21px for the icon.
- Truncating titles is allowed; altering them is not.
- Album art is optional. Leave it out, as it would break the three-color rule.
- [Developer Terms](https://developer.spotify.com/terms): don't build a history or database of Spotify
  content (so no "soundtrack of the night" saved to Postgres), and let the user disconnect and delete
  their data.
- [Developer Policy](https://developer.spotify.com/policy): no games or trivia quizzes built on Spotify. We
  only display the track next to a score tracker. Never tie it to scoring (e.g. "guess the song").

## Alternatives

| Option | Verdict |
| --- | --- |
| Manual "what's playing" text field | Works with any source, no account, about half a day. Nobody will keep it up to date, but a "tonight's playlist" label could be enough |
| [Last.fm](https://www.last.fm/api/show/user.getRecentTracks) | Best fallback. Spotify accounts can [link to it](https://support.last.fm/t/spotify-scrobbling/189), recent tracks are marked `nowplaying`, and reading needs an API key but no login. [Non-commercial use only](https://www.last.fm/api/tos). Local files don't show as now playing. The API pages refused automated access, so these API points come from search excerpts: **verify by hand** |
| [ListenBrainz](https://listenbrainz.readthedocs.io/en/latest/users/api/core.html) | Open service with a `playing-now` endpoint. Needs something that submits listens to it |
| Apple Music or others | Not evaluated: we found no verified "now playing" API. Revisit only if the WG does not use Spotify |
| Drop the strip | Fine too; nothing else depends on it |

## Effort and next steps

| Work | Estimate |
| --- | --- |
| Dashboard app, redirect URI, allowlist | 1 hour |
| PKCE login, callback, token refresh, disconnect | 1 day |
| Polling hook and state mapping, with tests | 0.5 day |
| Now-playing strip on the night screen (re-add it, see [Status](#status-2026-12-10)), states and attribution | 0.5 day |
| Manual testing with a real account | 0.5 day |
| HTTPS, only if the app is served from the home server | 0.5 day |

1. Answer the conditions above (who has Premium, how the laptop opens the app).
2. Implement [#24](https://github.com/Kaitoyzu/Gamenight-tracker/issues/24).

### Implementation checklist (copied from #24)

Before starting (human steps):
- Confirm that the owner of the Spotify developer app has Premium.
- Decide how the table laptop opens the app: `http://127.0.0.1:<port>` or HTTPS, never a plain LAN address.
- Create the app in the Spotify developer dashboard, register the exact redirect URI(s), e.g.
  `http://127.0.0.1:8080/callback`, and add the account that plays the music to the allowlist.
- Provide the Client ID as `VITE_SPOTIFY_CLIENT_ID` (a public value; there is no client secret).

Scope:
- `src/spotify/`: PKCE login with `state` check, `/callback` handling, token storage and refresh, disconnect.
  Scope `user-read-currently-playing` only.
- Polling hook: every 10 s plus once just after the track should end, paused while the tab is hidden,
  honours `Retry-After`.
- Now-playing strip on the night screen: connect and disconnect, title and artists, link to the track,
  black Spotify logo, no artwork.
- Fallback states: not configured, not connected, nothing playing or paused, ad, local file, podcast,
  offline or error, authorization expired.
- Tests for mapping API responses to strip states and for token refresh.

Done when:
- Connect, see the current track change, disconnect (removes all tokens).
- Every fallback state renders; the rest of the night screen works without Spotify.
- No track data or tokens are saved to the `Repository`, the database or the JSON export.
- Manually checked: ad, local file, nothing playing, private session.

No proof of concept was built and no live API calls were made: both need a Spotify developer app and a
Premium account. The edge cases marked "expect" or "assume" need checking during implementation.
