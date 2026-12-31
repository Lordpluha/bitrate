# @bitrate/desktop

The Bitrate player as a native desktop app (Tauri 2). Its renderer is its own React app,
drawn from the web-player Pencil designs and sharing only the workspace packages
(`@bitrate/ui-react`, `@bitrate/player`, `@bitrate/contracts`, `@bitrate/tailwind`) with the
web player. It adds what a desktop app needs: a tray, hide-to-tray, one running instance, a remembered window, external links in the
system browser, and `bitrate://` links.

## How it fits together

```
apps/desktop/
  index.html, src/        Vite + React renderer (TanStack Router, React Query, Zustand)
    main.tsx              entry: theme, providers, router, native bridge
    app/                  router tree, providers, global styles, session expiry
    screens/              one folder per screen; `ui/` parts and `model/` logic beside it
    widgets/              shell pieces shared by screens: top bar, library, player bar…
    features/             user actions: play a collection, like, follow, create playlist…
    entities/             API queries and mutations per domain, player store
    shared/               API client, zod schemas, i18n (en/uk/pl), theme, UI primitives
    native/               typed listeners for the shell's tray and deep-link events
  vite/                   dev API proxy
  src-tauri/src/
    lib.rs                plugins, setup, run loop
    server/               loopback server: renderer assets + API proxy, Host guard
    window/               main window, navigation policy, hide on close
    tray.rs, events.rs    tray menu and the renderer event contract
    tray/                 Linux workaround for tray labels lost by GNOME
    deep_link/            bitrate:// allowlist and routing
```

**Renderer.** Imports flow `app → screens → widgets → features → entities → shared`, all
through the `@/` alias. API answers are validated with desktop-owned zod schemas
(`shared/api/schemas`), because the generated contract leaves some bodies undocumented.
Every data-backed block draws its loading, empty, error and not-found states through
`shared/ui/QueryBoundary`. Strings live in `shared/i18n/messages/{en,uk,pl}`; UK and PL are
typed against English, so a missing key fails `check-types`. Playback is one chrome-less
`<bitrate-player>` that plays; the player bar and Now Playing are mirrors of it.

**Auth and the API.** The API authenticates with HttpOnly `SameSite=Lax` cookies only, so the
renderer never calls it cross-site. Every request goes to the renderer's own origin:

| Mode | Origin | `/api`, `/api-media` forwarded by |
|---|---|---|
| `tauri dev` | `http://localhost:1420` (Vite) | Vite proxy → `VITE_API_URL` |
| release | `http://127.0.0.1:47810` (first free of 47810–47815) | Rust loopback proxy → `BITRATE_API_URL` (build time) |

The loopback proxy strips `Domain` and `Secure` from the API's cookies (the loopback hop is
plain HTTP on the user's own machine; the hop to the API keeps TLS), rewrites redirects back
to the API, and rejects any `Host` other than its own (DNS-rebinding guard).

**Security.** The renderer may only listen to the shell's events
(`capabilities/default.json`); links, tray, deep links and window state are handled in Rust.
The CSP (`tauri.conf.json`, also sent by the loopback server) allows scripts from `'self'`
only. `style-src` includes `'unsafe-inline'` because `<bitrate-player>`'s Svelte custom
elements inject `<style>` into their shadow roots at runtime.

## Requirements

**Linux (Ubuntu/Debian):**
```bash
sudo apt install -y pkg-config libwebkit2gtk-4.1-dev build-essential libssl-dev \
  libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

**macOS:** `xcode-select --install`, then rustup as above.

**Windows:** WebView2 (preinstalled on Windows 11) and rustup with the MSVC toolchain.

## Run and build

```bash
# from the repo root — the renderer needs the built shared packages
pnpm install
pnpm turbo run build --filter=@bitrate/ui-react --filter=@bitrate/player

# API running on :3000 (see the root README), then:
pnpm --filter @bitrate/desktop tauri dev          # native window + Vite HMR
pnpm --filter @bitrate/desktop dev                # renderer only, in a browser

# release build against a deployed API (CI builds use https://api.bitrate.me)
BITRATE_API_URL=https://api.example.com pnpm --filter @bitrate/desktop tauri build

# point an installed build at another API for one launch, e.g. the local k3s one
BITRATE_API_URL=http://api.bitrate.localhost bitrate-desktop
```

`Bitrate could not be reached` on the login screen means the API the build talks to did
not answer: check `BITRATE_API_URL` (launch, then build time; `localhost:3000` otherwise).

## Checks

```bash
pnpm --filter @bitrate/desktop check-types        # renderer types
pnpm --filter @bitrate/desktop test               # vitest unit tests
pnpm --filter @bitrate/desktop build              # vite build
cargo clippy --manifest-path apps/desktop/src-tauri/Cargo.toml -- -D warnings
cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml
```

## In-app updates

Installed apps read `latest.json` from the newest GitHub Release at launch and every six hours.
A newer version is offered in a card; it downloads only after **Update** and installs on
**Restart**. `src-tauri/src/updates` does the work, `src/features/app-update` shows it. `.deb` and
`.rpm` installs ask for the administrator's password. `tauri dev` never offers an update.

- **Signing.** Packages are signed with the `TAURI_SIGNING_PRIVATE_KEY` secret and checked against
  `plugins.updater.pubkey` in `tauri.conf.json`. Losing the private key means installed apps can
  no longer update; keep a backup outside GitHub.
- **Publishing.** `release_apps_reusable.yml` attaches the packages, then writes `latest.json` with
  `scripts/write-update-manifest.mjs` once every platform has been built. It fails if one is
  missing or signed for another version.

## Deep links

| Link | Opens |
|---|---|
| `bitrate://` | home |
| `bitrate://album/<id>`, `playlist/<id>` | album, playlist |
| `bitrate://artist/<username>`, `user/<username>` | artist page, listener profile |
| `bitrate://search?q=<query>` | search |
| `bitrate://library`, `liked-songs`, `queue`, `charts`, `recents`, `notifications`, `friends`, `stats` | that screen |
| `bitrate://auth/callback?code=<code>` or `?error=<oauth_*>` | the end of a Google/Facebook sign-in |

Anything else is ignored.

## Google and Facebook sign-in

The provider's page runs in the system browser, whose cookies the app cannot see, so the API
hands the sign-in back with a one-time code:

1. The login or registration screen makes a PKCE pair (`entities/session/lib/createPkce.ts`),
   keeps the verifier in session storage and calls the `start_social_sign_in` command with the
   provider and the S256 challenge. Rust (`src-tauri/src/social_sign_in`) checks both and opens
   `<BITRATE_API_URL>/api/v1/auth/oauth/<provider>?client=native&codeChallenge=…` in the browser;
   the renderer never learns the API address.
2. The API returns to `bitrate://auth/callback?code=…` (valid 60 s, once, bound to the
   challenge). `deep_link` passes only a well-formed `code` or `error` on to
   `/auth/oauth-callback`.
3. `OAuthCallbackScreen` posts the code and the verifier to `POST /api/v1/auth/oauth/exchange`
   through the loopback origin, so the session cookies land in the app — or the 2FA step opens.

The command is the only native permission this adds (`allow-start-social-sign-in`).

## Known limits

- Versions released before in-app updates cannot update themselves: install a newer one once by
  hand.
- No offline mode or downloads yet (not started on any surface).
- Release builds are unsigned; signing and notarisation are the maintainer's to set up.
