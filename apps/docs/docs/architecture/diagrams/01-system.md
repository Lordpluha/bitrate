---
sidebar_position: 1
verified_commit: da885e0c1
---

# System architecture

## System landscape

Status: Implemented

Every person and every system around Bitrate in production. Dashed nodes exist in the code as an interface with nothing connected behind it.

```mermaid
flowchart LR
  listener([Listener])
  artist([Artist])
  operator([Operator])
  dev([Developer])

  subgraph bitrate["Bitrate"]
    clients["Client apps<br/>web, artists, desktop, mobile, admin"]
    backend["Backend<br/>API, operator API, worker, notifications"]
    mon["Monitoring<br/>Grafana, Prometheus, Loki"]
  end

  subgraph cf["Cloudflare"]
    zt["Zero Trust tunnels and Access"]
    r2[("R2 object storage")]
  end

  subgraph providers["External providers"]
    oauth["Google and Facebook OAuth"]
    ai["Anthropic, Mistral, OpenAI"]
    tg["Telegram Bot API"]
    smtp["SMTP provider"]
    sentry["Sentry"]
  end

  subgraph delivery["Delivery"]
    gh["GitHub Actions and Releases"]
    ghcr[("GHCR images")]
  end

  dsp["Streaming stores<br/>no partner connected"]:::planned

  listener --> clients
  artist --> clients
  operator --> zt --> clients
  operator --> zt --> mon
  clients --> backend
  backend --> r2
  backend --> oauth
  backend --> ai
  backend --> tg
  backend --> smtp
  backend --> sentry
  mon -->|alerts| tg
  mon -->|logs| r2
  dev --> gh --> ghcr -->|images| bitrate
  gh -->|deploys over SSH| bitrate
  backend -.-> dsp

  classDef planned stroke-dasharray:5 5
```

Sources: `apps/api/env.schema.ts`, `infra/k8s/overlays/prod`, `infra/k8s/monitoring`, `.github/workflows/deploy_reusable.yml`, `apps/api/src/modules/releases/distribution`

## System context

Status: Implemented

C4 level 1. Bitrate is one box; the arrows say what crosses its border.

```mermaid
flowchart TB
  listener["Listener<br/>(person)"]:::person
  artist["Artist<br/>(person)"]:::person
  operator["Operator<br/>(person)"]:::person
  bitrate["Bitrate<br/>(software system)<br/>Plays music, runs releases,<br/>moderates the catalogue"]:::system
  oauth["Google, Facebook<br/>(external)"]:::ext
  ai["AI model providers<br/>(external)"]:::ext
  tg["Telegram<br/>(external)"]:::ext
  mail["SMTP provider<br/>(external)"]:::ext
  r2["Cloudflare R2<br/>(external)"]:::ext
  sentry["Sentry<br/>(external)"]:::ext

  listener -->|"searches, plays, follows, asks support"| bitrate
  artist -->|"uploads masters, submits releases, plans promotion"| bitrate
  operator -->|"reviews releases, handles reports and support"| bitrate
  bitrate -->|"exchanges OAuth codes"| oauth
  bitrate -->|"generates plans, posts, answers, embeddings"| ai
  bitrate <-->|"support bot webhook, replies, staff alerts"| tg
  bitrate -->|"sends verification and reset mail"| mail
  bitrate -->|"stores audio, images, logs, backups"| r2
  bitrate -->|"reports errors and traces"| sentry

  classDef person fill:#0a5cff,color:#fff,stroke:#0a3fb0
  classDef system fill:#10131a,color:#fff,stroke:#10131a
  classDef ext fill:#6b7280,color:#fff,stroke:#4b5563
```

Sources: `apps/api/env.schema.ts`, `apps/api/src/app.module.ts`, `infra/observability/grafana/alerting/contact-points.yml`

## Containers

Status: Implemented

C4 level 2. The public API, the operator API and the worker are three processes started from one image ([ADR-0049](../0049-transcode-worker-process-boundary.md), [ADR-0068](../0068-operator-api-process.md)). The notifications service is the only service with its own database ([ADR-0090](../0090-notifications-service.md)).

```mermaid
flowchart LR
  subgraph clients["Clients"]
    wp["web-player<br/>Next.js, 3001"]
    wa["web-artists<br/>TanStack Start, 3002"]
    ad["admin<br/>Angular, 3005"]
    desk["desktop<br/>Tauri 2"]
    mob["mobile<br/>Expo"]
    sc["support-chat<br/>Vite microfrontend, 8080"]
  end

  edge["nginx edge<br/>80, 443, 8081"]

  subgraph image["One API image, three processes"]
    api["api<br/>main.ts, 3000"]
    aapi["admin-api<br/>main.admin.ts, 3007"]
    wrk["worker<br/>main.worker.ts, health 9101"]
  end

  ns["notifications-service<br/>NestJS, 3010"]

  pg[("PostgreSQL 16<br/>pgvector")]
  pgn[("PostgreSQL 16<br/>notifications")]
  redis[("Redis 7")]
  mq{{"RabbitMQ 4.4"}}
  qd[("Qdrant")]
  r2[("Cloudflare R2")]

  wp --> edge
  wa --> edge
  ad --> edge
  desk --> edge
  mob --> edge
  wp -. "loads at runtime" .-> sc
  wa -. "loads at runtime" .-> sc

  edge --> api
  edge --> aapi
  edge -->|"/me/notifications"| ns

  api --> pg & redis & qd & r2
  aapi --> pg & redis & r2
  wrk --> pg & redis & r2
  api -->|"events"| mq --> ns --> pgn
```

Sources: `infra/k8s/base`, `infra/k8s/components/notifications`, `infra/nginx/templates/prod.conf.template`, `apps/api/src/main.ts`, `apps/api/src/main.admin.ts`, `apps/api/src/main.worker.ts`

## Components

Status: Implemented

C4 level 3 for the public API process. Arrows are real imports between module folders. Edges to `users`, `users-auth`, `artists-auth` and `tokens` are left out because many modules have them.

```mermaid
flowchart TB
  subgraph identity["Identity"]
    ua["users-auth"]
    aa["artists-auth"]
    core["auth-core"]
    tok["tokens"]
    usr["users"]
  end
  subgraph catalogue["Catalogue"]
    tr["tracks"]
    al["albums"]
    ar["artists"]
    pl["playlists"]
    se["search"]
  end
  subgraph listening["Listening"]
    me["me"]
    hi["history"]
    rec["recommendations"]
    di["discovery"]
    fr["friends"]
  end
  subgraph workspace["Artist workspace"]
    rel["releases"]
    pro["promotion"]
    ap["artist-profile"]
    aw["artist-workspace"]
  end
  subgraph ops["Trust and support"]
    mod["moderation"]
    sup["support"]
    no["notifications<br/>outbox and relay"]
  end

  ua --> core --> tok
  aa --> core
  rel --> tr & al & no & ar
  pro --> rel
  no --> pro & al & tr
  tr --> no & ar
  al --> tr
  ar --> pl & tr
  pl --> tr
  se --> tr
  di --> rec & al & ar & tr
  rec --> hi & ar & tr
  hi --> rec & tr
  me --> tr
  fr --> no
  mod --> al & tr
  usr --> no & tr
  ua --> tr
  aa --> ar
  ap --> ar
```

Sources: `apps/api/src/app.module.ts`, `apps/api/src/app-core.module.ts`, `apps/api/src/modules`

## Code

Status: Implemented

C4 level 4 for the playback path, the densest part of the API. Method names match the source.

```mermaid
classDiagram
  class TrackPlaybackController {
    +openPlaySession()
    +streamRendition()
    +requestLicense()
  }
  class TrackPlaybackService {
    +getManifest(trackId)
    +openSession(input)
    +getRenditionStream(input)
    -paced(source)
  }
  class TrackLicenseService {
    +license(input) ClearKeyLicence
  }
  class PlaybackSessionService {
    +open(input)
    +authorize(token, trackId)
    +charge(session, audioMs)
    +revokeUser(userId)
    -recordActivity(userId, trackId)
    -chargeListener(userId, audioMs)
  }
  class LocalPlaybackPacer {
    +charge(subject, audioMs)
  }
  class StorageService {
    <<interface>>
    +getObjectStream(key, range)
    +upload(key, body, mime)
    +deletePrefix(prefix)
    +healthCheck()
  }
  class PrismaService
  class Redis

  TrackPlaybackController --> TrackPlaybackService
  TrackPlaybackController --> TrackLicenseService
  TrackPlaybackService --> PlaybackSessionService
  TrackPlaybackService --> StorageService
  TrackPlaybackService --> PrismaService
  TrackLicenseService --> PlaybackSessionService
  TrackLicenseService --> PrismaService
  PlaybackSessionService --> Redis
  PlaybackSessionService *-- LocalPlaybackPacer
```

Sources: `apps/api/src/modules/tracks/playback`, `apps/api/src/infra/storage/storage.types.ts`

## Dependencies

Status: Implemented

Workspace dependencies as declared in each `package.json`. `docs` depends on no workspace package. The SVG generator (`@lordpluha/svgr`, `@lordpluha/vite-svgr`) comes from npm.

```mermaid
flowchart LR
  subgraph apps["apps"]
    wp[web-player]
    wa[web-artists]
    sc[support-chat]
    ad[admin]
    de[desktop]
    mo[mobile]
    api[api]
    ns[notifications-service]
  end
  subgraph packages["packages"]
    ui[ui-react]
    tw[tailwind]
    pl[player]
    co[contracts]
    su[support-core]
    cv[converter]
    ncs[ncs-parser]
    nc[notification-client]
    nk[notification-contracts]
  end
  wp --> ui & tw & pl & co & su
  wa --> ui & tw & pl & co & su
  sc --> ui & tw & su
  ad --> tw & pl & co
  de --> ui & tw & pl & co
  mo --> co
  api --> cv & ncs & nc & su
  ns --> nk
  ns -. "tests only" .-> nc
  nc --> nk
  ui --> tw
  pl --> cv
```

Sources: `apps/web-player/package.json`, `apps/web-artists/package.json`, `apps/support-chat/package.json`, `apps/admin/package.json`, `apps/desktop/package.json`, `apps/mobile/package.json`, `apps/api/package.json`, `apps/notifications-service/package.json`, `packages/ui-react/package.json`, `packages/player/package.json`, `packages/notification-client/package.json`

## Domain context map

Status: Implemented

Bounded contexts and how they influence each other. U is upstream, D is downstream. Contexts inside the monolith share one database; write ownership between them is checked by an oxlint plugin ([ADR-0060](../0060-api-data-write-ownership.md)).

```mermaid
flowchart TB
  id["Identity<br/>listeners, artists, staff"]
  cat["Catalogue<br/>tracks, albums, playlists"]
  play["Playback<br/>sessions, keys, pacing"]
  taste["Taste<br/>events, similarity, feed"]
  rel["Release workspace<br/>drafts, rights, review"]
  pro["Promotion<br/>plans, posts, AI usage"]
  sup["Support<br/>conversations, knowledge"]
  mod["Moderation and staff<br/>reports, roles, audit"]
  notif["Notifications<br/>separate service"]
  dist["Distribution partner<br/>not connected"]:::planned

  id -->|"U/D shared account ids"| cat
  id -->|"U/D JWT, HS256 shared secret"| notif
  rel -->|"U/D publishes tracks and album"| cat
  cat -->|"U/D public tracks"| play
  play -->|"U/D playback events"| taste
  cat -->|"U/D candidates"| taste
  rel -->|"U/D release facts"| pro
  pro -->|"U/D approved follower message"| notif
  cat -->|"U/D published language, versioned zod events"| notif
  mod -->|"U/D approve, take down"| rel
  mod -->|"U/D operator replies"| sup
  rel -.->|"anti-corruption layer, DistributionAdapter"| dist

  classDef planned stroke-dasharray:5 5
```

Sources: `apps/api/oxlint/data-ownership.mjs`, `apps/api/src/modules`, `packages/notification-contracts/src`, `apps/api/src/modules/releases/distribution`

## Packages

Status: Implemented

What sits inside the workspace, by layer. Turborepo builds from the bottom up.

```mermaid
flowchart TB
  subgraph L4["Deployed apps"]
    direction LR
    a1[web-player] ~~~ a2[web-artists] ~~~ a3[admin] ~~~ a4[support-chat] ~~~ a5[docs]
  end
  subgraph L4b["Installed apps"]
    direction LR
    i1[desktop] ~~~ i2[mobile]
  end
  subgraph L3["Backend apps"]
    direction LR
    b1["api"] ~~~ b2[notifications-service]
  end
  subgraph L2["Shared product packages"]
    direction LR
    p1[ui-react] ~~~ p2[player] ~~~ p3[support-core] ~~~ p4[notification-client]
  end
  subgraph L1["Contracts and foundations"]
    direction LR
    f1[contracts] ~~~ f2[notification-contracts] ~~~ f3[tailwind] ~~~ f4[converter] ~~~ f5[ncs-parser]
  end
  L4 --> L2
  L4b --> L2
  L3 --> L2
  L2 --> L1
```

Sources: `pnpm-workspace.yaml`, `turbo.json`
