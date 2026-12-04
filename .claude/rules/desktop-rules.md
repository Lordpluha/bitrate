---
name: desktop-rules
description: Tauri 2 + React/Vite rules for apps/desktop — the standalone renderer (own screens, no web-player imports), the loopback origin that keeps cookie auth first-party, the Rust/renderer event and command boundary, the capabilities permission model and the CSP. Use whenever writing or reviewing a file under apps/desktop/, adding a native command or event, or changing tauri.conf.json or a capability file.
paths:
  - "apps/desktop/**"
license: MIT
metadata:
  author: lordpluha
  version: "2.0.0"
---

# Desktop rules — apps/desktop (Tauri 2 + React + Vite)

Read before writing any file in `apps/desktop/`. Pair with the `tauri` skill, which covers
framework mechanics; this file is project law. `apps/desktop/README.md` has the map.

## The renderer is its own app

`apps/desktop/src` is a standalone React renderer drawn from the web-player Pencil designs.
It shares only workspace packages with web-player: `@bitrate/ui-react` (public exports
only), `@bitrate/player`, `@bitrate/contracts` and `@bitrate/tailwind`.

- **Never import from `apps/web-player`** and never add `next/*` shims: the two apps evolve
  separately. Port an idea by rewriting it here.
- Layers flow `app → screens → widgets → features → entities → shared` via `@/`; a lower
  layer never imports a higher one, and screens never import each other (move shared parts
  down a layer).
- Validate API answers with the zod schemas in `shared/api/schemas`; the generated contract
  leaves some bodies undocumented (`GET /albums/{id}`, `POST /playlists`) — those go
  through `rawRequest` + `readJson`, not a cast.
- Every data-backed block draws loading, empty, error and not-found via `QueryBoundary`;
  screen-level failures use `FailureState`.
- Strings go in `shared/i18n/messages/{en,uk,pl}`; UK and PL are typed against English.
- Routes: screens without params in `app/router/shellScreens.ts`; routes with params are
  declared with literal paths in `entityScreens.ts` and read via `getRouteApi`.

## Auth needs one origin — never call the API cross-site

The API authenticates only with HttpOnly `SameSite=Lax` cookies. The renderer calls its own
origin (the API client's `baseUrl` is `''`); `/api` and `/api-media` are forwarded by
the Vite proxy in dev and by the Rust loopback server (`src-tauri/src/server`) in release.
Do not point the renderer at the API directly, use `tauri-plugin-http` for API calls, or
load the window from `tauri://` — each breaks the session or audio streaming.

The loopback server's `Host` guard, cookie rewrite and fixed port list are security and
state decisions: the port is part of the origin that owns `localStorage`.

## The Rust/renderer boundary

Native → renderer pushes are **events** whose names and payloads live in
`src-tauri/src/events.rs` and `src/native/nativeEvents.ts`; change both together and
validate payloads on the renderer side. Renderer → native calls are **commands**: declared
in Rust, registered in `generate_handler!`, and wrapped once in a typed renderer function —
never `invoke('...')` inline. Rust `snake_case` parameters arrive as `camelCase` from JS.

Prefer handling a native concern entirely in Rust (navigation policy, external links, tray,
deep links and window state are) over granting the renderer a plugin permission.

## Capabilities are security, not configuration

The window loads a non-`tauri://` origin, so `capabilities/default.json` lists it under
`remote.urls`, and grants only `core:event:allow-listen` / `allow-unlisten` and the app's own
update commands. A new command needs an entry in `build.rs` **and** its `allow-*` permission
there, or the renderer's call is rejected. Every
permission added grants the renderer — and anything that ever executes in it — real access
to the user's machine. Add the **narrowest** permission, scope filesystem grants with path
variables, and **state in your report exactly what you widened and why**.

## CSP

Set in `tauri.conf.json` and served by the loopback server for `index.html` (fallback
constant in `server/assets.rs` — keep the two identical). `script-src 'self'` only: no inline
scripts (the theme boot runs in `main.tsx` for that reason). `style-src 'unsafe-inline'` is
there for `<bitrate-player>`'s runtime shadow-root styles; never extend `'unsafe-inline'` or
`*` to scripts or connections to make something load.

## Renderer conventions

React function components, named exports, named React imports, named types in signature
positions, no production `any`. Design values come from `@bitrate/tailwind` tokens imported
by `src/app/styles/global.css` — do not add a second token source.

## Commands

```bash
pnpm --filter @bitrate/desktop dev                 # renderer only (Vite, :1420)
pnpm --filter @bitrate/desktop tauri dev           # full app (API on :3000)
pnpm --filter @bitrate/desktop check-types         # tsc -b
pnpm --filter @bitrate/desktop test                # vitest
pnpm --filter @bitrate/desktop build               # vite build
cargo clippy --manifest-path apps/desktop/src-tauri/Cargo.toml -- -D warnings
cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml
```

Linux needs `pkg-config` and the WebKitGTK/GTK dev packages for any cargo command; if they
or the Rust toolchain are missing, say so rather than reporting a pass. Signed release
builds and code signing are the user's to run.

## Related

- `tauri` skill — invoke, capabilities, events, why Tauri 1 material misleads.
- `.claude/rules/typescript.md`, `.claude/rules/code-principles.md`.
