# @bitrate/mobile

## 2.3.2

### Patch Changes

- Updated dependencies [3eeeda8]
- Updated dependencies [3bbb60b]
  - @bitrate/contracts@4.4.0

## 2.3.1

### Patch Changes

- Updated dependencies [fef2242]
  - @bitrate/contracts@4.3.0

## 2.3.0

### Minor Changes

- fa5f6f4: Added Google and Facebook sign-in to the desktop app and the Android app. The sign-in runs in the system browser and comes back on `bitrate://auth/callback` with a one-time code: the API ends a start made with `client=native` and an S256 PKCE challenge there, keeps the code for a minute as a hash bound to that challenge, and opens the session only when the app posts the code with its verifier to the new `POST /auth/oauth/exchange` — so the cookies land in the app, with 2FA still asked for. Both apps ask for the documents first and say so when a button is used without them. The iOS build does not offer it yet, because App Store rules require Sign in with Apple next to it.

### Patch Changes

- ee44406: Signing in to an account with two-factor authentication asked for the code again. The app waited for a pending token in the login response that the API keeps in an httpOnly cookie, so it treated a 2FA account as signed in. It now opens the code step whenever the API says a code is required and verifies with the cookie, as the web player and desktop app do.
- 7df1135: Desktop releases now cover Intel Macs and Windows on ARM. The macOS `.dmg` and update package are universal (Apple silicon and Intel), and Windows gains a native ARM64 NSIS installer beside the x64 ones; `latest.json` lists `darwin-x86_64` and `windows-aarch64`, and matches each installer by its architecture so the x64 and ARM64 Windows packages never stand in for each other. When the Apple secrets are set, the macOS app is signed with a Developer ID certificate and notarized. On iOS, music now keeps playing when the app goes to the background or the screen locks.
- Updated dependencies [3c60cc4]
  - @bitrate/contracts@4.2.0

## 2.2.0

### Minor Changes

- 01efebd: The Android app offers new versions itself: it downloads the update after you press **Update** and opens Android's installer. Profile can check for updates by hand.

### Patch Changes

- d3865eb: The Android app no longer closes right after it starts: the native audio player module could not
  load under React Native's New Architecture. Requests to the API work on a phone, where every
  response used to be rejected, and release builds talk to the production API instead of localhost.
- 14c3587: Choosing a search filter such as Tracks or Albums no longer closes the mobile app. If a screen
  does fail, the app now shows a message with a retry button instead of closing.
- Updated dependencies [7502a5d]
  - @bitrate/contracts@4.1.0

## 2.1.1

### Patch Changes

- 0e21265: Patched `react-native-track-player` 4.1.2 so its Android module compiles against React Native 0.88, where `Arguments.fromBundle` takes a non-null `Bundle`: a track without its original item now resolves to `null`, as the JavaScript side already expects.
- Updated dependencies [ca03389]
  - @bitrate/contracts@4.0.1

## 2.1.0

### Minor Changes

- 649a551: The mobile app gained sign-in, including the two-factor code step, registration with the legal
  consent, and password recovery (request a link, set a new password). The session rides on the
  API's cookies in the platform cookie store, survives restarts, and a session that cannot be
  refreshed returns the listener to the login screen instead of failing.
- fe71f4e: The mobile app replaced the Expo starter screens with its own foundations: a typed API client
  on `@bitrate/contracts` that refreshes the cookie session on a 401, TanStack Query and Zustand
  for state, a generated bridge from the shared design tokens (Dark, Light and Neutral themes),
  English, Ukrainian and Polish translations, and Jest unit tests that also run in CI. Its first
  screen checks the connection to the Bitrate API.
- 2354fa5: The mobile app became a player: Home with resume, a quick grid, recommendation rows and recently
  played; search with type filters; Library and Liked Songs; Profile with theme (System, Dark,
  Light, Neutral) and language (English, Українська, Polski) choices. Navigation and playback live
  in the floating Mobile Island, and a full-screen Now Playing view seeks and skips. Tracks play
  through react-native-track-player (an `<audio>` element on web) from the API's play sessions;
  tracks with only encrypted renditions say they cannot play on mobile yet.

### Patch Changes

- e6a7f28: The mobile app now opens the login screen for a signed-out listener instead of "This screen
  doesn't exist", returns to login right after logging out, opens Profile and Liked Songs (their
  routes were unreachable), and records listened tracks after 15 seconds so Recently played, the
  Resume tile and the Library history fill up.
- Updated dependencies [0322580]
- Updated dependencies [b66d7b4]
- Updated dependencies [a7c1301]
- Updated dependencies [7f7da3d]
- Updated dependencies [3027772]
- Updated dependencies [1010f0d]
- Updated dependencies [25b185b]
- Updated dependencies [c4b59b6]
- Updated dependencies [9efe8de]
- Updated dependencies [cb0f4d7]
  - @bitrate/contracts@4.0.0

## 2.0.1

### Patch Changes

- e4472e6: Transitive dependencies with published advisories were moved to patched releases through workspace overrides: tinypool 2.2 under Docusaurus (two critical advisories), deepmerge-ts 8 under the Prisma CLI, serialize-javascript 7, uuid 11, postcss-selector-parser 7 and katex 0.18. node-forge and braces, used only by Expo's build tooling, have no patched release yet and are listed in the audit's ignore list with that reason.

## 2.0.0

### Major Changes

- adc2b7c: Every workspace package moved from the `@spotify/` namespace to `@bitrate/`, the first step of
  the rebranding described in `apps/docs/docs/brand/`. Imports, `--filter` targets in `Taskfile.yml`,
  `lefthook.yml`, and the CI workflows, and the agent-layer rules under `.claude/` were updated to
  match. Documentation that narrates the removed `@spotify/tokens` and `@spotify/tokens-generator`
  packages kept the original names, because those packages never existed under the new namespace.
- adc2b7c: The project is now named Bitrate everywhere it names itself: repository metadata, README,
  CONTRIBUTING, the Docusaurus site, the agent layer under `.claude/`, and the GitHub URLs,
  which now point at `github.com/Lordpluha/bitrate`. `PRODUCT.md` no longer describes the brand
  as undecided scaffolding — it records Bitrate, the purple primary, and the three themes as
  settled, and points at `apps/docs/docs/brand/` for the rest.

  The Expo app changed its display name, slug, deep-link scheme, and bundle identifier
  (`com.lordpluha.spotifymobile` to `com.lordpluha.bitratemobile`), so existing installs and
  deep links do not carry over.

  `@bitrate/svgr`'s path-resolution tests derived the workspace root from one developer's home
  directory, so they only passed on that machine and broke the moment the checkout was renamed.
  They now derive it from the test file's own location.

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
