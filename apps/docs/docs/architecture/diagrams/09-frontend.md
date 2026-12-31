---
sidebar_position: 9
verified_commit: da885e0c1
---

# Frontend architecture

## Frontend overview

Status: Implemented

Five client apps, one microfrontend and one shared player.

```mermaid
flowchart TB
  subgraph apps["Apps"]
    wp["web-player<br/>Next.js 16, FSD"]
    wa["web-artists<br/>TanStack Start, FSD"]
    ad["admin<br/>Angular 22, clean architecture"]
    de["desktop<br/>Tauri 2, React"]
    mo["mobile<br/>Expo, React Native"]
    sc["support-chat<br/>Vite, React"]
  end
  subgraph shared["Shared"]
    ui["ui-react"]
    tw["tailwind tokens"]
    pl["bitrate-player<br/>Svelte 5 custom element"]
    co["contracts"]
    su["support-core/client"]
  end
  tp["react-native-track-player"]
  wp & wa & de --> ui & pl & co & tw
  ad --> pl & co & tw
  mo --> co & tp
  sc --> ui & su
  wp & wa -.->|"MFECP at runtime"| sc
```

Feature-Sliced Design in `web-player` and `web-artists`. An import may go down, never up or sideways ([ADR-0002](../0002-web-player-feature-sliced-design.md)).

```mermaid
flowchart LR
  app --> views --> widgets --> features --> entities --> shared
```

The operator panel points inward instead ([ADR-0036](../0036-admin-clean-architecture.md)):

```mermaid
flowchart LR
  presentation --> application --> domain
  infrastructure --> domain
  config["app.config"] --> application
  config --> infrastructure
```

Sources: `apps/web-player/src`, `apps/web-artists/src`, `apps/admin/src/app`, `apps/desktop/src`, `apps/mobile/lib`, `packages/player/src`

## Rendering flow

Status: Implemented

```mermaid
flowchart TB
  subgraph next["web-player, Next.js"]
    r1["/ and /artist, /album, /legal"] --> s1["Server components,<br/>revalidated public data, SEO"]
    r2["/main"] --> s2["Client shell,<br/>data from TanStack Query"]
  end
  subgraph tss["web-artists, TanStack Start on Nitro"]
    r3["/ and auth pages"] --> s3["Server rendered"]
    r4["/dashboard"] --> s4["beforeLoad checks the session<br/>through a server function"]
  end
  subgraph spa["Client only"]
    r5["admin: Angular, zoneless"]
    r6["desktop: Vite SPA from the loopback server"]
    r7["support-chat: mounted into the host"]
  end
  r8["mobile: native views"]
  s1 & s2 & s3 & s4 --> hy["Hydration"]
  hy --> ce["bitrate-player defined in the browser"]
```

Sources: `apps/web-player/src/app`, `apps/web-artists/src/routes`, `apps/web-artists/src/shared/auth`, `apps/admin/src/app/app.config.ts`, `apps/desktop/src/main.tsx`

## Routing

Status: Implemented

Route groups of the web player. Page files only adapt params and render a view ([ADR-0010](../0010-next-routes-as-adapters.md)).

```mermaid
flowchart LR
  root["app/"] --> h["(home)<br/>/, /pl, /uk"]
  root --> l["(landing)<br/>/artist/:username, /album/:id,<br/>/legal/:slug, /login"]
  root --> a["(auth)<br/>/auth/*, /verify-email"]
  root --> m["main/, needs a session"]
  root --> of["/offline"]
  root --> x["/api/health, /llms.txt"]
  m --> m1["feed, search, library, charts,<br/>recents, stats, taste"]
  m --> m2["artist, album, user"]
  m --> m3["(playlists): playlist, liked-songs"]
  m --> m4["friends, activity, notifications"]
  m --> m5["queue, lyrics"]
  m --> m6["settings, preferences, profile"]
```

Artist portal and operator panel:

```mermaid
flowchart LR
  subgraph wa["web-artists"]
    d["/dashboard, session guard"] --> d1["music"] --> d2["music/:releaseId"]
    d --> d3["analytics"] & d4["promotion"] & d5["distribution"] & d6["profile, settings"]
  end
  subgraph ad["admin, a permission per route"]
    o["overview"] ~~~ q["moderation"] ~~~ su["support, knowledge gaps"] ~~~ ca["catalog, albums, playlists"] ~~~ re["releases, release-changes"] ~~~ sf["staff, roles, audit"]
  end
```

Sources: `apps/web-player/src/app`, `apps/web-artists/src/routes`, `apps/admin/src/app/app.routes.ts`

## State management

Status: Implemented

Web player. Server data stays in TanStack Query, client state in small Zustand stores next to the code that owns them ([ADR-0005](../0005-client-state-zustand.md)).

```mermaid
flowchart TB
  subgraph server["Server state"]
    tq["TanStack Query"]
  end
  subgraph client["Client state, Zustand"]
    ps["player store<br/>queue, position, repeat"]
    pe["player element store"]
    se["settings store"]
  end
  subgraph local["Browser storage"]
    ls["localStorage: device id,<br/>settings, theme, library sort"]
    ss["sessionStorage: one-time prompts"]
  end
  form["React Hook Form and zod"]
  url["URL: search, ids"]
  api["API"]
  tq <--> api
  se <-->|"after mount"| ls
  se <-->|"/me/settings"| api
  ps <-->|"BitrateConnect: /me/player, queue"| api
  ps --> pe --> el["bitrate-player element"]
  el -->|"statechange, ended"| ps
  form -->|"mutation"| tq
  url --> tq
```

Sources: `apps/web-player/src/entities/Player/model`, `apps/web-player/src/entities/Settings`, `apps/web-player/src/features/BitrateConnect`, `apps/web-player/src/shared/store`, `apps/web-player/src/app/_provider.tsx`

## Design system architecture

Status: Implemented

```mermaid
flowchart LR
  subgraph tw["packages/tailwind, CSS only"]
    pal["palette"] --> th["themes: base, global, components"]
    lay["layout"] --> th
    typ["typography"] --> th
  end
  subgraph ui["packages/ui-react"]
    base["Base UI primitives"] --> cva["CVA variants and cn()"] --> comp["Components"]
    svg["SVG sources,<br/>@lordpluha/vite-svgr"] --> comp
  end
  th -->|"@theme variables"| comp
  th --> pl["bitrate-player, through the shadow root"]
  th --> adm["admin, spartan-ng"]
  comp --> apps["web-player, web-artists,<br/>desktop, support-chat"]
  comp --> sb["Storybook, ui.bitrate.me"]
  pen["Pencil designs"] -->|"token sync scripts"| th
  th -->|"design token check"| mob["mobile theme"]
  sb --> t["Unit, snapshot, axe, screenshot tests"]
```

Sources: `packages/tailwind/src`, `packages/ui-react/src`, `packages/ui-react/vite.config.ts`, `scripts/sync-pen-tokens.mjs`, `scripts/check-design-tokens.mjs`, `.github/workflows/ui_react_reusable.yml`

## Microfrontend architecture

Status: Implemented

The support chat is the only microfrontend ([ADR-0091](../0091-support-chat-microfrontend.md)). It ships its own React, so the hosts can upgrade separately.

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant H as Host: web-player or web-artists
  participant M as support.bitrate.me
  participant A as api

  B->>H: Open a page
  alt Chat enabled at build time
    H->>M: GET /mfecp/manifest.json
    M-->>H: Entry, styles, version
    H->>M: Load the SupportChat bundle
    H->>H: Mount with audience, locale, owner, fetch
    B->>A: Create a conversation, send a message (host cookies)
    A-->>B: SSE: text, citations, state
  else Chat cannot be loaded
    H->>H: The page works without it
  end
```

Sources: `apps/support-chat`, `apps/web-player/src/features/SupportChat`, `apps/web-artists/src/features/support-chat`, `packages/support-core/src/client`

## Client caching

Status: Implemented

```mermaid
flowchart TB
  rq([Request]) --> k{"What is it?"}
  k -- "page navigation" --> n["Network, /offline as fallback"]
  k -- "/_next/static" --> cf["Service worker cache first"]
  k -- "images and icons of the app" --> nf["Network first, cached copy as fallback"]
  k -- "API GET" --> q{"Fresh in TanStack Query?"}
  q -- yes --> mem["Memory"]
  q -- no --> et["HTTP cache, then If-None-Match"] --> srv["API: 304 or 200"]
  k -- "audio" --> no["Never stored, MSE buffer only"]
  k -- "current user" --> inf["Kept until sign-out"]
```

| Data | Fresh for |
|---|---|
| Search | 30 to 60 s |
| Liked tracks and playlists | 30 to 60 s |
| Artist, album, charts | 5 min |
| Similar tracks, categories | 10 min |

Sources: `apps/web-player/public/sw.js`, `apps/web-player/src/entities`, `apps/web-player/src/features/Search`, `apps/web-player/src/shared/hooks/useAuth.ts`

## Frontend data flow

Status: Implemented

One read and one write in the web player, with the session refresh that parallel requests share.

```mermaid
sequenceDiagram
  autonumber
  participant C as Component
  participant Q as TanStack Query
  participant F as openapi-fetch and middleware
  participant A as API

  C->>Q: useQuery(key)
  Q->>F: GET, typed by contracts
  F->>A: fetch with cookies
  A-->>F: 401
  F->>A: One POST /auth/refresh for all waiting requests
  alt Refreshed
    F->>A: Repeat the request
    A-->>Q: Data
    Q-->>C: Render
  else Refused
    F-->>C: Go to /auth/login, only inside /main
  end
  C->>Q: useMutation
  Q->>A: POST or PUT
  A-->>Q: Result
  Q->>Q: Invalidate keys, toast on error
  Q-->>C: Fresh data
```

Sources: `apps/web-player/src/shared/api`, `apps/web-player/src/app/_provider.tsx`, `packages/contracts/src`
