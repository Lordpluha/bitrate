# @bitrate/desktop

## 1.3.3

### Patch Changes

- Updated dependencies [3eeeda8]
- Updated dependencies [3bbb60b]
  - @bitrate/contracts@4.4.0

## 1.3.2

### Patch Changes

- Updated dependencies [cc79f2f]
  - @bitrate/ui-react@1.6.1

## 1.3.1

### Patch Changes

- 6a65106: On Linux the tray menu could open with blank items for as long as the app ran. The app now announces the menu labels again shortly after launch, so a blank menu recovers the next time it is opened.
- Updated dependencies [fef2242]
- Updated dependencies [00a7fbf]
  - @bitrate/contracts@4.3.0
  - @bitrate/ui-react@1.6.0

## 1.3.0

### Minor Changes

- 7df1135: Desktop releases now cover Intel Macs and Windows on ARM. The macOS `.dmg` and update package are universal (Apple silicon and Intel), and Windows gains a native ARM64 NSIS installer beside the x64 ones; `latest.json` lists `darwin-x86_64` and `windows-aarch64`, and matches each installer by its architecture so the x64 and ARM64 Windows packages never stand in for each other. When the Apple secrets are set, the macOS app is signed with a Developer ID certificate and notarized. On iOS, music now keeps playing when the app goes to the background or the screen locks.
- fa5f6f4: Added Google and Facebook sign-in to the desktop app and the Android app. The sign-in runs in the system browser and comes back on `bitrate://auth/callback` with a one-time code: the API ends a start made with `client=native` and an S256 PKCE challenge there, keeps the code for a minute as a hash bound to that challenge, and opens the session only when the app posts the code with its verifier to the new `POST /auth/oauth/exchange` — so the cookies land in the app, with 2FA still asked for. Both apps ask for the documents first and say so when a button is used without them. The iOS build does not offer it yet, because App Store rules require Sign in with Apple next to it.

### Patch Changes

- Updated dependencies [3c60cc4]
- Updated dependencies [d03f3ed]
  - @bitrate/contracts@4.2.0
  - @bitrate/ui-react@1.5.0

## 1.2.0

### Minor Changes

- ab6ad32: Added in-app updates to the desktop app: it checks for a new version at launch and every six hours, offers it in a card, downloads it only after the listener agrees, and restarts into it. Settings shows the installed version and can check on demand. Updates are signed, and work for AppImage, `.deb`, `.rpm`, Windows and macOS installs.

### Patch Changes

- f4674d6: Fixed installed desktop apps showing "Bitrate could not be reached" at sign-in: release builds now talk to the production API instead of `localhost:3000`, and setting `BITRATE_API_URL` when launching the app points it at another API without rebuilding.
- cc86322: The desktop app asked the API for a track's encrypted audio without saying so, and got a 404 or the
  wrong bytes; it now requested the encrypted rendition explicitly (ADR-0077).
- Updated dependencies [7502a5d]
  - @bitrate/contracts@4.1.0

## 1.1.1

### Patch Changes

- Updated dependencies [ca03389]
  - @bitrate/contracts@4.0.1

## 1.1.0

### Minor Changes

- f45b9c1: Added the native Bitrate desktop app: its own renderer for every player screen — home, search and genres, albums, artists, playlists, liked songs, library, recents, queue, charts, lyrics, notifications, friends, activity, profiles, listening stats and settings — in English, Ukrainian and Polish, signed in through a loopback proxy to the API, with a tray icon (show, play/pause, next, previous, quit), hide-to-tray on close, a single running instance, a remembered window size and position, external links opening in the system browser, and `bitrate://` links to albums, artists, playlists, profiles, search and library screens.

### Patch Changes

- Updated dependencies [ff9249c]
  - @bitrate/ui-react@1.4.1
  - @bitrate/player@2.1.1

## 1.0.0

### Major Changes

- adc2b7c: Infrastructure identifiers moved off the Spotify name. The Postgres databases are now
  `bitrate`, `bitrate_shadow`, `bitrate_test`, and `bitrate_test_shadow`; the Docker network is
  `bitrate-network`; every container and container-image OS user is `bitrate-*`; the mail sender
  is `no-reply@bitrate.local`; and the admin panel's Knex data source lives in
  `bitrate_postgres_local`. The Postgres role and password the performance workflows spin up in
  CI are now `bitrate` / `bitrate_password`.

  Two identifiers break existing consumers. The Prometheus metrics `spotify_api_http_requests_total`
  and `spotify_api_http_request_duration_ms_sum` are now `bitrate_api_http_*`, so dashboards and
  alerts querying the old names stop returning data. The Redis rate-limit key prefix changed from
  `spotify:throttle:` to `bitrate:throttle:`, so counters in flight at deploy time reset and every
  client starts from a clean budget once.

  The Tauri desktop app renamed its Rust crate (`spotify-desktop` to `bitrate-desktop`, library
  `bitrate_desktop_lib`), its bundle identifier (`com.lordpluha.bitrate-desktop`), and its product
  name, which is now `Bitrate` rather than a hyphenated slug — so the produced bundle filenames
  change. Its dev-only VNC password is `bitrate`.

  Existing databases are not migrated. A running environment needs its volume recreated and the
  migrations and seed re-run.

- adc2b7c: Every workspace package moved from the `@spotify/` namespace to `@bitrate/`, the first step of
  the rebranding described in `apps/docs/docs/brand/`. Imports, `--filter` targets in `Taskfile.yml`,
  `lefthook.yml`, and the CI workflows, and the agent-layer rules under `.claude/` were updated to
  match. Documentation that narrates the removed `@spotify/tokens` and `@spotify/tokens-generator`
  packages kept the original names, because those packages never existed under the new namespace.

### Minor Changes

- 92bdb41: Every app now wears the Bitrate mark instead of its scaffold's icon.

  Three apps still shipped their template's identity: the docs site showed the Docusaurus dinosaur as
  both logo and favicon, `apps/desktop` carried Tauri's default icon across all sixteen platform
  sizes, and `apps/mobile` carried Expo's — including the Android adaptive icon, its themed
  monochrome layer, the splash image, and the web favicon.

  The desktop set is regenerated with Tauri's own `tauri icon`, so `.icns` and `.ico` are properly
  multi-resolution rather than renamed PNGs. Its Android and iOS output was discarded: this app
  targets desktop only, and those thirty-five files would have been dead weight.

  Mobile needed more than new pixels. The Android adaptive foreground keeps the mark inside the
  central 66% that the launcher mask guarantees — verified against circular, squircle, and square
  masks — and the monochrome layer is a flat silhouette so Android 13 can recolour it. `icon.png`
  carries no alpha channel, which iOS rejects. `app.json` also held Expo's pale blue `#E6F4FE`
  adaptive background and a white/black splash; all three are the brand dark now.

  The docs site's social card was Docusaurus's, its navbar read `@bitrate/docs`, and the logo's alt
  text was "Site logo". Five unused template images went with them.

  Its `url` is still Docusaurus's `your-docusaurus-site.example.com` placeholder — the site is not
  deployed anywhere, so the correct value depends on where it will live.

- 10095e5: Every application image moved from the `node:22-alpine` base to `node:24-alpine`, matching
  the Node version CI already built and tested against. Previously CI ran on Node 24 while
  each shipped container ran Node 22, so no pipeline exercised the runtime that actually
  served traffic.

### Patch Changes

- 10095e5: Bumped Vite from 8.0.16 to 8.2.2 in every workspace on that major.

  The bump was prompted by `build.emptyOutDir` appearing not to clear `packages/ui-react/dist`,
  but that turned out to be correct behaviour rather than a bug, and 8.2.2 behaves the same:
  Vite empties the directories rollup actually writes (`dist/esm`, `dist/cjs`) and not the
  nominal `build.outDir`. `dist/types` comes from `vite-plugin-dts`, which is not a rollup
  output, so nothing built in ever clears it — that is what `scripts/clean-dist.mjs` is for,
  and both it and `vite.config.ts` now say so.
