---
sidebar_position: 3
verified_commit: da885e0c1
---

# Communication and integration architecture

## Sequence

Status: Implemented

Playing a track from the web player. The session token goes in the `t` query parameter because a native audio element cannot refresh a cookie ([ADR-0067](../0067-playback-sessions.md)).

```mermaid
sequenceDiagram
  autonumber
  participant P as bitrate-player
  participant W as web-player
  participant N as nginx
  participant A as api
  participant R as Redis
  participant D as PostgreSQL
  participant S as R2

  W->>N: POST /tracks/{id}/play-sessions (cookie)
  N->>A: 10 req/s per address
  A->>D: Track, renditions, key id
  A->>R: Count distinct tracks, store session and budget
  A-->>W: Manifest, token, expiresAt
  W->>P: Manifest and range fetcher
  opt Encrypted renditions
    P->>A: POST /tracks/{id}/license?t=token
    A->>R: Session alive?
    A->>D: Wrapped content key
    A-->>P: ClearKey licence, no-store
  end
  loop Every 10-second fragment
    P->>N: GET /tracks/{id}/cmaf/{bitrate}?t=token (Range)
    N->>A: 20 req/s per address, token cut from the log
    A->>R: Check session, charge track budget and listener bucket
    alt Within budget
      A->>S: GetObject with Range
      S-->>P: 206 through the API
    else Ahead of real time
      A-->>P: 429 with Retry-After
    end
  end
  W->>A: POST /me/playback-events
```

Sources: `apps/api/src/modules/tracks/playback`, `apps/web-player/src/entities/Player`, `infra/nginx/snippets/api-routes.conf`

## Data flow (DFD)

Status: Implemented

Level 1. Rounded shapes are processes, cylinders are stores, rectangles are outside parties.

```mermaid
flowchart LR
  L[Listener]
  A[Artist]
  O[Operator]
  p1(["1 Sign in"])
  p2(["2 Prepare releases"])
  p3(["3 Process audio"])
  p4(["4 Serve playback"])
  p5(["5 Learn taste"])
  p6(["6 Moderate"])
  p7(["7 Notify"])
  d1[("D1 Accounts, sessions")]
  d2[("D2 Releases, drafts")]
  d3[("D3 Catalogue, renditions, keys")]
  d4[("D4 Audio and images, R2")]
  d5[("D5 Playback events, similarity")]
  d6[("D6 Play sessions, Redis")]
  d7[("D7 Notifications, own DB")]

  L & A & O -->|credentials| p1 --> d1
  A -->|masters, metadata| p2 --> d2
  p2 -->|masters| d4
  p2 -->|jobs| p3
  d4 -->|master| p3 -->|encrypted CMAF| d4
  p3 -->|byte index, wrapped keys| d3
  d3 --> p4
  d4 -->|byte ranges| p4 -->|audio, licence| L
  p4 <--> d6
  L -->|plays, skips| p5 --> d5
  d5 --> p5 -->|feed, radio| L
  O -->|decisions| p6 --> d2 & d3
  p2 & p6 -->|release published| p7 --> d7 -->|inbox| L
```

Sources: `apps/api/src/modules`, `apps/notifications-service/src`

## Event flow

Status: Implemented

From a database change to a row in the listener's inbox. The event and the change commit together, delivery is at least once, and `dedupeKey` removes repeats.

```mermaid
sequenceDiagram
  autonumber
  participant S as Domain service (api)
  participant D as API PostgreSQL
  participant Y as Outbox relay (api)
  participant Q as RabbitMQ
  participant N as notifications-service
  participant E as Notifications PostgreSQL

  S->>D: BEGIN, change, INSERT NotificationOutbox, COMMIT
  loop Every second
    Y->>D: Oldest event with availableAt in the past
    Y->>D: Postpone it 30 s to 5 min (claim)
    Y->>D: Read names and follower ids
    Y->>Q: Publish, at most 1000 followers per event
    Q-->>Y: Accepted within 5 s
    Y->>D: DELETE the outbox row
  end
  Q->>N: Deliver, prefetch 10
  N->>N: Validate the zod schema
  N->>E: INSERT, skip duplicates by dedupeKey
  N-->>Q: ack
```

Sources: `apps/api/src/modules/notifications`, `packages/notification-client/src`, `packages/notification-contracts/src`, `apps/notifications-service/src`

## Event topology

Status: Implemented

One topic exchange, one quorum queue, one dead-letter queue. Routing keys equal event names.

```mermaid
flowchart LR
  subgraph producers["Written to the outbox by"]
    u["users: follow"]
    f["friends: request, accept"]
    w["worker: standalone track published"]
    r["releases: release published"]
    p["account purge, api and admin-api"]
  end
  ob[("NotificationOutbox")]
  relay["Relay in the api process"]
  ex{{"topic exchange<br/>notifications"}}
  q[["notifications_queue<br/>quorum, 10 retries,<br/>delay 5 to 60 s"]]
  dlq[["notifications_queue.dlq<br/>quorum"]]
  c["notifications-service"]
  al["Grafana alert"]

  u & f & w & r & p --> ob --> relay --> ex
  ex -->|user.followed| q
  ex -->|friend.requested| q
  ex -->|friend.accepted| q
  ex -->|track.published| q
  ex -->|release.published| q
  ex -->|user.purged| q
  q --> c
  q -->|"retries used up or invalid"| dlq --> al
```

Sources: `packages/notification-contracts/src/events.ts`, `apps/notifications-service/src/config/rabbitmq.config.ts`, `apps/notifications-service/src/dead-letter-queue.ts`, `apps/api/src/modules/notifications`

## API integration

Status: Implemented

Which client uses which API, and where its types come from. Contracts are generated from Swagger ([ADR-0004](../0004-openapi-data-layer.md)).

```mermaid
flowchart LR
  subgraph docs["OpenAPI documents"]
    s1["api /swagger/json"]
    s2["admin-api /swagger/json"]
    s3["notifications-service /swagger/json"]
  end
  gen["pnpm gen:api<br/>openapi-typescript"]
  co["@bitrate/contracts"]
  s1 & s2 & s3 --> gen --> co

  co --> wp["web-player<br/>openapi-fetch, openapi-react-query"]
  co --> wa["web-artists<br/>openapi-fetch"]
  co --> de["desktop<br/>openapi-fetch and own zod schemas"]
  co --> mo["mobile<br/>openapi-fetch"]
  co --> ad["admin<br/>HttpClient, zod, mappers"]

  wp & de & mo --> pub["Listener routes /api/v1"]
  wa --> art["Artist routes /api/v1/artists"]
  ad --> adm["Operator routes /api/v1/admin"]
  wp --> nt["/api/v1/me/notifications"]
  de --> nt
  tg["Telegram"] -->|"webhook with secret header"| wh["/api/v1/support/telegram/webhook"]
```

Sources: `packages/contracts/src`, `apps/web-player/src/shared/api/client`, `apps/desktop/src/shared/api`, `apps/mobile/lib/api`, `apps/admin/src/app/infrastructure`, `apps/api/src/modules/support/telegram`

## Protocol interaction

Status: Implemented

```mermaid
flowchart LR
  B["Browser and native apps"]
  T["Tauri renderer"]
  LP["Rust loopback proxy<br/>127.0.0.1:47810"]
  N["nginx"]
  CFD["cloudflared"]
  API["api, admin-api"]
  NS["notifications-service"]
  PG[("PostgreSQL")]
  RD[("Redis")]
  MQ{{"RabbitMQ"}}
  QD[("Qdrant")]
  R2[("R2")]
  SM["SMTP"]
  TG["Telegram"]

  B -->|"HTTPS, HTTP/2, TLS 1.2 or 1.3"| N
  T -->|"HTTP on loopback"| LP -->|"HTTPS"| N
  CFD -->|"HTTP 8081 inside the cluster"| N
  N -->|"HTTP/1.1"| API
  N -->|"HTTP/1.1"| NS
  API -->|"SSE, support answers"| B
  API -->|"206 byte ranges"| B
  API -->|"PostgreSQL wire, 5432"| PG
  API -->|"RESP, Lua scripts, 6379"| RD
  API -->|"AMQP 0-9-1, 5672"| MQ --> NS
  API -->|"REST with API key, 6333"| QD
  API -->|"S3 over HTTPS, SigV4"| R2
  API -->|"SMTP, STARTTLS"| SM
  TG -->|"HTTPS webhook"| N
  API -->|"Bot API over HTTPS"| TG
```

No WebSocket is used. nginx still passes upgrade headers to the API, and nothing on the API side answers them.

Sources: `infra/nginx/templates/prod.conf.template`, `infra/nginx/snippets`, `apps/desktop/src-tauri/src/server`, `apps/api/src/modules/support/chat/sse`, `apps/api/src/infra/s3/s3.service.ts`

## Timing

Status: Implemented

Deadlines that matter during one 180-second track. Values come from the constants in the code; the bars show windows, not measurements.

```mermaid
gantt
  title Playback clocks, seconds from pressing play
  dateFormat X
  axisFormat %M:%S
  section Client
  Buffer target 30 s            :c1, 0, 30s
  One fragment request, limit 15 s :c2, 0, 15s
  Wait before a quality upgrade 8 s :c3, after c1, 8s
  section Pacing
  Audio allowed ahead 60 s      :p1, 0, 60s
  Listener burst 150 s          :p2, 0, 150s
  section Track
  Track audio                   :t1, 0, 180s
  Next track prefetched near the end :t2, after p2, 30s
  section Tokens
  Access token 5 min            :a1, 0, 300s
  Play session, track plus 15 min :a2, 0, 1080s
```

Sources: `apps/api/src/modules/tracks/playback`, `packages/player/src/engine/cmaf/adaptiveBitrate.ts`, `packages/player/src/engine/cmaf/streamLoaderOptions.ts`, `apps/api/env.schema.ts`

## Background jobs

Status: Implemented

13 BullMQ queues on Redis. [ADR-0086](../0086-rabbitmq-replaces-bullmq.md) moves them to RabbitMQ one at a time; only notifications has moved so far.

```mermaid
flowchart LR
  subgraph onDemand["Started by a request"]
    q1[["audio-processing<br/>5 tries, 5 s backoff"]]
    q2[["release-publishing<br/>5 tries, 10 s"]]
    q3[["promotion<br/>2 tries, 5 s"]]
    q4[["support-telegram<br/>3 in, 5 out"]]
    q0[["audio-processing-dead-letter"]]
  end
  subgraph timed["Scheduled"]
    s1[["stuck-tracks, 10 min"]]
    s2[["listening-stats, 15 min"]]
    s3[["support-knowledge, 15 min and on start"]]
    s4[["account-purge, 6 h"]]
    s5[["support-retention, 6 h"]]
    s6[["audit-retention, 24 h"]]
    s7[["playback-events-retention, 24 h"]]
    s8[["track-similarity, 03:00 UTC"]]
  end
  wk["worker process"]
  ap["api process"]
  aa["admin-api<br/>only adds jobs"]

  aa --> q1 & q2 & q4
  ap --> q1
  q1 --> wk
  wk -->|"failed for good"| q0
  wk -->|"track settled"| q2
  s1 --> wk
  q2 & q3 & q4 --> ap
  s2 & s3 & s4 & s5 & s6 & s7 & s8 --> ap
```

`AUDIO_PROCESSING_WORKER_ENABLED` decides whether the API process also takes conversion jobs.

Sources: `apps/api/src/infra/queues`, `apps/api/src/modules/tracks/processing`, `apps/api/src/modules/history/listening-stats.consumer.ts`, `apps/api/src/modules/recommendations`, `apps/api/src/modules/promotion/promotion.queue.ts`, `apps/api/src/infra/worker`
