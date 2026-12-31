# Web-player landing: behavior and implementation

> Status: implemented on 2026-10-13 on `design/web-player-restructure`; see the results below.
> Reference prototype: `pencil/web-player-design/landing/motion-prototype.html`.
> Static design: `pencil/web-player-design/landing/landing.pen`.
> Motion rules: [Motion](../brand/motion.md).

## Goal and boundaries

Logged-out and logged-in visitors who open `/` see the new Bitrate landing. It has eleven
full-screen scenes and works on desktop, on phones and with touch. It replaces the old landing
(Welcome, QR code, Premium features, Plans, For students), including the plan copy taken from
Spotify.

- **Workspace:** `apps/web-player` only. `apps/api` is consumed as is: `GET /health/ready`.
- **Not included:**
  - plans and pricing (a separate task with Bitrate's own plans);
  - switching the whole app to Unbounded and Inter (separate);
  - per-service health and uptime history (needs an API status endpoint first).

## Observable behavior and contracts

- **Route.** `/` is served by its own route group with the landing header (scene nav, Dark/Light/Dim
  theme switch) and the landing footer. `/auth/*`, `/login*`,
  `/verify-email` and `/legal/*` keep the current header and footer. The `proxy.ts` public-route
  rules stay as they are. Static assets the landing needs must not be redirected to login.
- **Scenes**, in the prototype's order and copy:
  1. Signal
  2. Play. Save. Return.
  3. Playlist Workshop
  4. Your player. Your rules.
  5. A library with a memory
  6. Follow the sound
  7. Same queue. New scene.
  8. Beyond the play button
  9. Partners
  10. Team
  11. Start
- **Navigation.**
  - Desktop moves between scenes with the wheel, ↑/↓, PageUp/PageDown, Space, Home/End, the side
    dots and the header links. The URL hash follows the scene, and a deep link (`/#library`)
    opens that scene.
  - Phones and touch screens swipe vertically between scenes. The support chat, the status
    panel, the physics fields (partner spheres, team pit) and inputs keep their own native
    scrolling and dragging.
- **Motion.**
  - GSAP drives scene enter and leave.
  - Three.js renders the particle surface. It loads lazily, only on the client and after first
    paint.
  - Without WebGL the 2D canvas particles and DOM spheres take over.
  - With `prefers-reduced-motion: reduce` every scene is shown statically in a scrollable page.
    There is no 3D, no loops and no autoplay.
  - The intro logo loader plays once per session.
- **Rendering.**
  - The page renders on the server: headings, copy and links are in the HTML.
  - `ThemeProvider` renders its children before hydration. The inline theme script already sets
    the theme class, so there is no flash.
- **Fonts.** Unbounded, Inter and JetBrains Mono load through `next/font`, scoped to the landing
  route.
- **Language.**
  - Landing copy exists in en, uk and pl, in a landing-local catalog keyed by the app locale.
  - The app ships only en, uk and pl, so every locale has landing copy.
- **Calls to action.** The whole landing works without an account; the web player does not.
  - A guest is never sent to `ROUTES.main` (it would bounce to login): the hero and the final
    scene offer "Create account" (`ROUTES.auth.registration`) and "Log in" (`ROUTES.auth.login`).
  - A signed-in visitor sees "Open web player" (`ROUTES.main`) and "Player preview" instead, and
    no account links.
- **Service status** (footer pill and panel). Every 60 s while the tab is visible it polls the
  API's `GET {NEXT_PUBLIC_API_URL}/api/v1/health/ready` and the web player's own `GET /api/health`,
  whose server probes the other services:
  - The panel shows one row per service with its state, and the time of the last check. There are
    no uptime bars.

    | Row | Source | Address |
    |---|---|---|
    | API | `/api/v1/health/ready`, asked by the browser | `NEXT_PUBLIC_API_URL` |
    | Web player | `/api/health` answering at all | same origin |
    | Artist portal | its home page; any answer below 500 is up | `WEB_ARTISTS_URL` |
    | Support chat | `/mfecp/manifest.json` | `SUPPORT_CHAT_URL` |
    | Notifications | `/health/ready` | `NOTIFICATIONS_SERVICE_URL` |

  - Ready → "Operational"; an answer that is not ready (503) → "Degraded"; network error or
    timeout → "Unreachable"; before the first answer → "Checking". The artist portal has no
    "Degraded": a server error counts as "Unreachable".
  - Support chat and notifications get no row where their address is not set.
  - The pill sums the rows up: all up → "All systems operational", some failing → "Degraded
    performance", none reachable → "Status unavailable".
- **Support chat.** The landing has no demo assistant. It renders the app's real support chat
  ([ADR-0074](../architecture/0074-support-assistant-core-and-channels.md)) itself, so on phones
  its button sits above the scene bar and hides on scenes where it would cover a block; the
  app-wide button stays off `/`. When the support service does not answer, the chat says it is
  temporarily unavailable. The chat ships only in builds with `SUPPORT_CHAT_ENABLED=true`.
- **Demo features** stay and are labelled as demo where they show data:
  - team bubbles with GitHub links;
  - partner placeholder marks.
- **Accessibility.** Each scene is a labelled region and the counter and dots are buttons with
  labels. Focus is visible, Esc closes panels, and contrast follows the tokens.

## Acceptance and evidence

| ID | Observable criterion | Verification | Result / limitation |
|---|---|---|---|
| AC-1 | `/` renders the eleven scenes with the prototype's copy; the old landing and Spotify plan copy are gone | e2e: headings of every scene; grep for removed widgets | Pass: e2e asserts all eleven scene regions and no old copy; Welcome, QR code, For students, Plans and Premium features are deleted |
| AC-2 | Server HTML contains the hero heading and CTA links before hydration | e2e: request `/` with JavaScript disabled | Pass: e2e with JavaScript disabled finds the hero h1 and the Open web player link |
| AC-3 | Wheel, keys, dots and hash navigation move between scenes on desktop | e2e (desktop) | Pass: e2e (desktop) ArrowDown, a dot, the wheel, End and a `/#library` deep link. Input during a transition is dropped by design; a typed hash waits for it |
| AC-4 | A vertical swipe changes scenes on touch; swipes inside the status panel, assistant and physics fields do not | e2e (mobile, touch events) | Pass: e2e (Pixel 5) a synthetic swipe flips the scene; a swipe on `#partnerZone` does not |
| AC-5 | Without WebGL the 2D fallbacks render and nothing throws | e2e with WebGL disabled, console clean | Pass: e2e with WebGL context creation blocked: DOM partner bubbles render, no page errors |
| AC-6 | Reduced motion shows a static, scrollable page without 3D or loops | e2e with `reducedMotion: 'reduce'`; screenshot baseline | Pass: e2e with reduced motion (static, scrollable, no scroll lock, intro hidden); new `landing-default.png` baseline, reproducible on a second run. The stage canvas is hidden for the shot: masking it painted the whole viewport, so the first baseline checked nothing |
| AC-7 | en, uk and pl copy switch with the app locale | unit test of the landing catalog and fallback | Pass: `copy.unit-spec.ts` (uk, pl, English fallback for missing keys, interpolation) |
| AC-8 | Status pill reflects `/health/ready`: 200, 503, network error, initial checking | unit test of the status hook with a mocked fetch | Pass: `serviceStatus.unit-spec.ts` covers the mapping (pending, 200, 503, network error); the hook is a thin React Query call, not mocked end to end |
| AC-9 | CTAs point at `ROUTES`; a guest gets account links and no link into the player; a signed-in visitor sees "Open web player" | unit + e2e | Pass: `SceneCtas.unit-spec.tsx` + e2e with and without a `user_access_token` cookie |
| AC-10 | Other routes still render after the `ThemeProvider` change | existing e2e and screenshot suites, type check, lint | Pass: unit 277/277, check-types clean, auth e2e 4/4, `next build` green after adding Suspense boundaries the server-rendered ThemeProvider exposed (login, verify-email, search, library, header search). The login mobile screenshot differs only by dev-server overlays when run against `next start` |
| AC-11 | Landing JavaScript for Three.js and GSAP is not in the first-load chunk | `next build` output: Three.js arrives as a dynamic chunk | Pass: `next build` + `next start`: the Three.js and gsap chunks are not among the 17 scripts in the `/` HTML; they load by dynamic import |

## Decisions and approval

The user agreed in this session's interview (2026-10-13):

1. Replace the old landing entirely.
2. Port the prototype 1:1 with GSAP and Three.js, loaded lazily on the client, with the 2D and
   static fallbacks.
3. Give `/` its own route group with the landing header and footer.
4. Load the landing fonts on the landing only.
5. Fix server rendering in `ThemeProvider`.
6. Languages: **en, uk and pl only** — the app's whole locale set.
7. Keep the demo features and label them.
8. Work on the current design branch (`design/web-player-restructure`). This replaces the
   recommended separate branch.
9. Route the calls to action through `ROUTES`.
10. Tests: a static snapshot, e2e for navigation and touch, and unit tests for the logic.
11. Service status: the real `/health/ready` with a single row, option (a).

Plan confirmation: the user confirmed the plan in the same session on 2026-10-13 ("Подтверждаю, начинай реализацию").

## Removed after review

- The header's "Play signal" sound toggle (a WebAudio synth) and everything that reacted to its
  level: the stage pulse, the spectra lift and the cursor equalizer. The user asked for it to go.

## Styling

The landing is styled with Tailwind on the design tokens (the user asked for a full migration
after the first port shipped as hand-written CSS):

- `lib/styles/landing.styles.ts` holds the former stylesheet as `[marker, utilities]` entries in
  cascade order; context selectors are arbitrary variants (`[.win_&]:`, `max-[820px]:`).
- `lc(markers, extra)` merges the entries an element carries with `cn`; former inline styles are
  `extra` utilities. Where an inline value used to beat a selector, or a rule was `!important`,
  the utility carries Tailwind's `!` so the cascade is unchanged.
- Hex values from the prototype markup map to palette tokens; the brand-mark gradient stays.
- Inside the landing, text inherits the landing fonts (the app's `* { font-family }` base rule
  had put Poppins on unstyled text).
- Verification: computed styles of every landing element compared before and after in nine
  states (desktop and phone; dark, light and dim; no JavaScript; assistant and status open) on a
  production build: identical apart from zero-width border colours and equivalent
  `background-position` values.

## Implementation plan

1. **Dependencies and shell.**
   - Add `gsap`, `@gsap/react` and `three` (+ `@types/three`) to `apps/web-player`.
   - Create the route group `app/(home)/` for `/`, with its layout, landing fonts and metadata.
     Move `page.tsx` out of `(landing)`.
   - Fix `ThemeProvider` so it renders before hydration.
   - Check that the landing assets pass the proxy matcher.
2. **Slice structure** (FSD).
   - `views/LandingView` holds the scene composition, the scene engine (navigation, hash, keys,
     wheel and touch with ignore zones) and the landing catalog `model/messages.ts` (en, uk, pl).
   - Scenes are `views/LandingView/ui/scenes/*`.
   - Shared, landing-only widgets live in `widgets/Landing*` where reuse is plausible: header,
     footer status, assistant.
   - The WebGL stage is `views/LandingView/lib/stage` and is loaded with dynamic `import()`.
   - The old LandingView pieces and the unused Plans, PremiumFeatures and QR widgets are removed.
3. **Scenes.** Port them in order 1 → 11, each with copy from the catalog and its GSAP enter
   timeline. Physics (partners, team, cradle) and the logo loader are ported as client modules.
4. **Status.** A `useServiceStatus` hook (React Query, 60 s polling, paused while hidden) feeds
   the pill and panel.
5. **Tests.**
   - Unit: catalog fallback, status mapping, scene index and hash logic.
   - e2e: the landing spec rewritten for AC-1 to AC-6 and AC-9.
   - Screenshot: the reduced-motion baseline replaces `landing-default.png`.
6. **Checks.** These run through `run-heavy.py` where heavy:
   - `pnpm --filter @bitrate/web-player check-types`;
   - `lint` and `test:unit`;
   - e2e and screenshot for landing and smoke routes;
   - `next build` for chunking.
7. **Docs.** Update `apps/docs` (web-player landing notes, specs status). The prototype stays the
   design reference.

**Risks.**
- The `ThemeProvider` change affects every route; it is covered by the existing suites, AC-10.
- WebGL in CI can be flaky. e2e runs with WebGL disabled plus one SwiftShader smoke check.
- Bundle size: Three.js is lazily loaded, AC-11.
- Rollback is reverting the landing commits; the old view stays in git history.
