---
sidebar_position: 8
verified_commit: da885e0c1
---

# Architectural patterns

## Transactional outbox

Status: Implemented

Used for notification events. Other BullMQ producers still add a job after the commit; a sweep or a start-up check covers the lost ones.

```mermaid
flowchart LR
  subgraph tx["One transaction"]
    ch["Domain change"]
    ob[("NotificationOutbox")]
  end
  rl["Relay, every second"]
  mq{{"RabbitMQ"}}
  ch --- ob
  rl -->|"1 claim: move availableAt"| ob
  rl -->|"2 publish, wait for the broker"| mq
  rl -->|"3 delete the row"| ob
  crash["Crash between 2 and 3"] -.->|"sent again, consumer drops it"| mq
```

Sources: `apps/api/src/modules/notifications`

## Event sourcing

Status: Not used

State lives in rows, and history in separate logs. Nothing is rebuilt from events.

```mermaid
flowchart LR
  subgraph today["Today"]
    cmd["Command"] --> row[("Current state row")]
    cmd --> log[("Append-only logs:<br/>AuditLog, TrackProcessingAttempt,<br/>PlaybackEvent")]
  end
  subgraph es["Event sourcing would be"]
    c2["Command"]:::planned -.-> es1[("Event stream")]:::planned -.->|"replay"| pr[("Projection")]:::planned
  end
  classDef planned stroke-dasharray:5 5
```

Sources: `apps/api/prisma/schema/audit.prisma`, `apps/api/prisma/schema/track.prisma`, `apps/api/prisma/schema/recommendation.prisma`

## CQRS

Status: Partial

There is no command or query bus. Two read models are computed apart from the writes, on the same database.

```mermaid
flowchart LR
  w["Write: plays"] --> ev[("PlaybackEvent, ListeningHistory")]
  ev -->|"15 min"| c1[("Counters on Track and Artist")]
  ev -->|"nightly"| c2[("TrackSimilarity")]
  c1 --> r1["Read: charts, search order"]
  c2 --> r2["Read: feed, radio, similar"]
  md["Help and legal pages"] -->|"on start and every 15 min"| q[("Qdrant collection, alias swap")] --> r3["Read: support answers"]
```

Sources: `apps/api/src/modules/history/listening-stats.service.ts`, `apps/api/src/modules/recommendations/similarity`, `apps/api/src/modules/support/knowledge`

## Saga

Status: Partial

Publishing a release is an orchestrated process across the API and the worker, with a status as its state. There is no saga framework.

```mermaid
sequenceDiagram
  autonumber
  participant U as Artist
  participant O as ReleasePublishingService
  participant W as Worker
  participant D as PostgreSQL

  U->>O: Publish
  O->>D: READY to PUBLISHING (claim)
  O->>O: Queue publish job
  Note over O,D: Compensation: queueing failed, status returns to READY
  O->>D: Create hidden tracks from the masters
  O->>W: One conversion per track
  W-->>O: track-settled, for each track
  alt All ready
    O->>D: Publish tracks, album, RELEASED, outbox row
  else One failed
    O->>D: PUBLISH_FAILED, nothing visible
    Note over O,D: Operator retry keeps converted tracks
  end
```

Sources: `apps/api/src/modules/releases/release-publishing.service.ts`, `apps/api/src/modules/releases/release-publishing.consumer.ts`, `apps/api/src/modules/tracks/processing/audio-processing.consumer.ts`

## Change data capture (CDC)

Status: Not used

The outbox publishes chosen events by polling. Nothing reads the PostgreSQL write-ahead log.

```mermaid
flowchart LR
  subgraph today["Today"]
    a["Outbox row"] -->|"poll, 1 s"| b["Relay"] --> c{{"RabbitMQ"}}
  end
  subgraph cdc["CDC would be"]
    w[("WAL")]:::planned -.-> z["Connector"]:::planned -.-> k{{"Stream"}}:::planned -.-> wh[("Warehouse")]:::planned
  end
  classDef planned stroke-dasharray:5 5
```

Sources: `apps/api/src/modules/notifications/notification-outbox-relay.service.ts`

## Circuit breaker

Status: Not used

No breaker keeps state between calls. Budgets and fallbacks do part of the job.

```mermaid
stateDiagram-v2
  state "Today: support assistant" as T {
    [*] --> Answering
    Answering --> Operator: model error in this turn
    Answering --> Operator: monthly budget or token cap reached
    Operator --> Answering: next conversation tries again
  }
```

A real breaker would remember failures:

```mermaid
stateDiagram-v2
  state "Sketch" as S {
    [*] --> Closed
    Closed --> Open: errors over a threshold
    Open --> HalfOpen: after a pause
    HalfOpen --> Closed: trial call works
    HalfOpen --> Open: trial call fails
  }
```

Sources: `apps/api/src/modules/support/chat`, `apps/api/src/modules/promotion/ai/generator`

## Bulkhead

Status: Partial

Isolation by process, resource limit and concurrency. All processes still share one node and one Redis.

```mermaid
flowchart LR
  subgraph n["One node"]
    subgraph p1["api: 1 CPU, 512 MiB"]
      a["Listener and artist HTTP"]
      j["promotion, support,<br/>scheduled jobs"]
    end
    subgraph p2["worker: 2 CPU, 1 GiB"]
      f["ffmpeg, 2 jobs"]
    end
    subgraph p3["admin-api: 0.5 CPU, 512 MiB"]
      o["Operator HTTP"]
    end
    subgraph p4["notifications-service: 0.5 CPU, 384 MiB"]
      q["prefetch 10"]
    end
  end
  p1 & p2 & p3 --> r[("Shared Redis and PostgreSQL")]
  p4 --> own[("Own PostgreSQL and queue")]
```

Sources: `infra/k8s/base`, `infra/k8s/components/notifications/service.yaml`, `apps/api/src/modules/tracks/processing/audio-processing.consumer.ts`, `apps/notifications-service/src/config/rabbitmq.config.ts`

## Retry and exponential backoff

Status: Implemented

| Where | Attempts | Delay |
|---|---|---|
| Player fragment request | 3 | 200 ms, doubling, 15 s timeout |
| Audio conversion | 5 | 5 s, doubling |
| Release publishing | 5 | 10 s, doubling |
| Support knowledge | 5 | 30 s, doubling |
| Telegram send | 5 | 5 s, doubling |
| Promotion job | 2 | 5 s |
| Outbox relay | no limit | 30 s, doubling, at most 5 min |
| RabbitMQ consumer | 10 | 5 s more each time, at most 60 s |

```mermaid
flowchart LR
  a["Attempt n"] --> ok{"Worked?"}
  ok -- yes --> d([Done])
  ok -- no --> p{"Can a retry help?"}
  p -- "no: 4xx, invalid payload" --> x([Fail now or DLQ])
  p -- yes --> l{"Attempts left?"}
  l -- yes --> w["Wait base x 2^n"] --> a
  l -- no --> f([Settle as failed])
```

No random jitter is added to these delays.

Sources: `apps/api/src/infra/queues`, `apps/api/src/modules/promotion/promotion.queue.ts`, `packages/player/src/engine/cmaf/fragmentRequest.ts`, `packages/player/src/engine/cmaf/streamLoaderOptions.ts`, `apps/api/src/modules/notifications/notification-outbox-relay.service.ts`, `apps/notifications-service/src/config/rabbitmq.config.ts`

## Dead letter queue (DLQ)

Status: Implemented

Two queues, handled differently.

```mermaid
flowchart LR
  subgraph au["Audio, BullMQ"]
    q1[["audio-processing"]] -->|"failed for good"| d1[["audio-processing-dead-letter"]]
    q1 -->|"unreadable payload"| d1
    d1 --> s["Sentry, track FAILED"] --> rp["Artist or operator reprocesses"] --> q1
  end
  subgraph nt["Notifications, RabbitMQ"]
    q2[["notifications_queue"]] -->|"10 failures or invalid"| d2[["notifications_queue.dlq"]]
    d2 --> g["Grafana alert"] --> mv["Fix, then shovel messages back"] --> q2
  end
```

Sources: `apps/api/src/infra/queues/audio-processing.queue.ts`, `apps/api/src/modules/tracks/processing/audio-processing.consumer.ts`, `apps/notifications-service/src/rmq-ack.interceptor.ts`, `infra/k8s/README.md`

## Idempotency

Status: Implemented

There is no general idempotency key header. Each path uses a key from its own domain.

```mermaid
flowchart LR
  r1["Playback event sent twice"] --> k1["unique userId and clientPlayId"]
  r2["Upload submitted twice"] --> k2["jobId from track and source file"]
  r3["Telegram redelivers an update"] --> k3["jobId from update id"]
  r4["Event delivered twice"] --> k4["unique userId and dedupeKey"]
  r5["Two publish actions"] --> k5["UPDATE where status is the expected one"]
  r6["Old conversion finishes late"] --> k6["UPDATE where audioUrl is still this source"]
  k1 & k2 & k3 & k4 & k5 & k6 --> one([One effect])
```

Sources: `apps/api/prisma/schema/recommendation.prisma`, `apps/api/src/infra/queues/audio-processing.queue.ts`, `apps/api/src/modules/support/telegram/support-telegram.service.ts`, `apps/notifications-service/prisma/schema.prisma`, `apps/api/src/modules/releases/release-publishing.service.ts`

## Rate limiting

Status: Implemented

```mermaid
flowchart TB
  r([Request]) --> n["nginx per address<br/>API 10/s, media 20/s, web 30/s,<br/>operator sign-in 10/min"]
  n --> g["ThrottlerGuard in Redis, per address<br/>100/min by default"]
  g --> t{"Route"}
  t -- "sign-in" --> a["10/min, then account lock"]
  t -- "play session" --> b["120/min per address and per user,<br/>120 different tracks in 10 min"]
  t -- "audio range" --> c["1200/min, then pacing:<br/>track budget and listener bucket"]
  t -- "support" --> d["10 conversations and 20 messages a minute,<br/>token cap, monthly budget"]
  t -- "promotion" --> e["Monthly AI allowance per artist"]
```

Sources: `infra/nginx/snippets/upstreams.conf`, `apps/api/src/common/config/rate-limit.config.ts`, `apps/api/src/infra/observability/redis-throttler.storage.ts`, `apps/api/src/modules/tracks/playback`, `apps/api/src/modules/support/chat/support-limits.ts`, `apps/api/src/modules/promotion/usage`

## Cache-aside

Status: Implemented

Invalidation bumps a version number, so no key scan is needed and old entries expire on their own.

```mermaid
sequenceDiagram
  participant S as Service
  participant C as CacheService
  participant R as Redis
  participant D as PostgreSQL

  S->>C: wrap(ns, key, ttl, load)
  C->>R: GET ns:version, then ns:v7:key
  alt Hit
    R-->>S: Value
  else Miss or read error
    C->>D: load()
    C->>R: SET ns:v7:key EX ttl
    C-->>S: Value
  end
  Note over S,R: After a write: INCR ns:version, readers move to v8
```

Sources: `apps/api/src/infra/cache/cache.service.ts`, `apps/api/src/infra/cache/cache.constants.ts`

## Replication

Status: Not used

Every store has one instance. Copies exist only as backups.

```mermaid
flowchart LR
  api["Reads and writes"] --> pg[("PostgreSQL primary")]
  pg -->|"dump every 6 h"| bk[("Backup")]
  pg -.->|"streaming replication"| rep[("Read replica")]:::planned
  rep -.-> rd["Charts, analytics"]:::planned
  mq{{"RabbitMQ quorum queue,<br/>one member"}}
  classDef planned stroke-dasharray:5 5
```

The queues already have the quorum type, so more brokers would add replicas without changing the consumers.

Sources: `infra/k8s/base/postgres.yaml`, `infra/k8s/components/notifications/rabbitmq.yaml`, `apps/notifications-service/src/config/rabbitmq.config.ts`

## Sharding

Status: Not used

Data is split by service, not by key.

```mermaid
flowchart LR
  subgraph today["Today: split by service"]
    a["Core data"] --> d1[("postgres")]
    b["Notifications"] --> d2[("postgres-notifications")]
  end
  subgraph sketch["Sketch: split by key"]
    r["Router by userId"]:::planned -.-> s1[("Plays, shard 1")]:::planned
    r -.-> s2[("Plays, shard 2")]:::planned
  end
  classDef planned stroke-dasharray:5 5
```

`PlaybackEvent` and `ListeningHistory` grow fastest. Partitioning them by month would come long before sharding.

Sources: `apps/api/prisma/schema/recommendation.prisma`, `apps/api/prisma/schema/history.prisma`, `infra/k8s/components/notifications/postgres.yaml`

## Service discovery

Status: Implemented

Kubernetes DNS. nginx resolves names at request time, so a recreated Service does not need a reload. Prometheus finds pods through the Kubernetes API.

```mermaid
flowchart LR
  ng["nginx"] -->|"api + $svc_suffix"| dns["Cluster DNS"]
  ap["api"] -->|"postgres, redis, qdrant, rabbitmq"| dns
  dns --> sv["ClusterIP Service"] --> pod["Ready pods"]
  pr["Prometheus"] -->|"pods by app label"| k8s["Kubernetes API"] --> pod
```

Sources: `infra/nginx/k8s/resolver.conf`, `infra/nginx/snippets/api-routes.conf`, `infra/observability/prometheus/prometheus.prod.yml`

## Distributed locking

Status: Implemented

Two kinds: a Redis lease where work is slow, PostgreSQL locks where work is a transaction.

```mermaid
sequenceDiagram
  participant A as Turn A
  participant B as Turn B
  participant R as Redis

  A->>R: SET turn:{id} ownerA NX EX 120
  R-->>A: OK
  B->>R: SET turn:{id} ownerB NX EX 120
  R-->>B: nil, refused
  A->>A: Call the model once
  A->>R: Lua: delete only if the owner is A
```

```mermaid
flowchart LR
  l1["pg_advisory_xact_lock"] --> u1["Report limits per reporter,<br/>artist accounts per browser"]
  l2["SELECT FOR UPDATE"] --> u2["Release changes,<br/>compilation sources"]
  l3["BullMQ job lock, 10 min"] --> u3["One worker per conversion"]
```

Sources: `apps/api/src/modules/support/chat/support-turn-lock.ts`, `apps/api/src/modules/moderation/moderation.service.ts`, `apps/api/src/modules/artists-auth/artist-accounts.service.ts`, `apps/api/src/modules/releases/release-change-rules.ts`, `apps/api/src/modules/releases/compilation-source.ts`

## Leader election

Status: Not used

No process is a leader. Scheduled work runs once because BullMQ keeps one scheduler per id in Redis and gives each job to one consumer.

```mermaid
flowchart LR
  a1["api replica 1"] -->|"upsert the same scheduler id"| r[("Redis")]
  a2["api replica 2"] -->|"upsert the same scheduler id"| r
  r -->|"one job per tick"| one["Whichever consumer takes it"]
  nx["After BullMQ: @nestjs/schedule with a lease<br/>in PostgreSQL (ADR-0086)"]:::planned
  r -.-> nx
  classDef planned stroke-dasharray:5 5
```

Sources: `apps/api/src/modules/history/listening-stats.consumer.ts`, `apps/api/src/modules/users/account-purge/account-purge.consumer.ts`, `apps/docs/docs/architecture/0086-rabbitmq-replaces-bullmq.md`

## Graceful degradation

Status: Implemented

```mermaid
flowchart LR
  p["Playback"] --> p1["Adaptive bitrate"] --> p2["Clear rendition without ClearKey"] --> p3["Native audio without MSE"]
  c["Cache"] --> c1["Read error: load from PostgreSQL"]
  s["Support"] --> s1["Assistant"] --> s2["Fixed text and an operator"]
  r["Recommendations"] --> r1["Similar tracks"] --> r2["Popular and fresh"]
  o["Offline"] --> o1["Service worker shows /offline"]
  h["Host pages"] --> h1["Render without the chat"]
  a["Audit log"] --> a1["Write failed: log it, keep the response"]
```

Sources: `packages/player/src/engine/cmaf`, `apps/api/src/infra/cache/cache.service.ts`, `apps/api/src/modules/support/chat/support-turn.service.ts`, `apps/api/src/modules/recommendations/serving`, `apps/web-player/public/sw.js`, `apps/api/src/infra/observability/audit.interceptor.ts`
