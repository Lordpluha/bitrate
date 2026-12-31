---
sidebar_position: 4
verified_commit: da885e0c1
---

# Data architecture

## Conceptual data model

Status: Implemented

Business concepts only, without attributes.

```mermaid
erDiagram
  LISTENER ||--o{ PLAYLIST : creates
  LISTENER }o--o{ ARTIST : follows
  LISTENER }o--o{ LISTENER : "is friends with"
  LISTENER ||--o{ PLAY : makes
  ARTIST ||--o{ RELEASE : prepares
  RELEASE ||--|{ RECORDING : contains
  RELEASE ||--|{ CONTRIBUTOR : credits
  RELEASE |o--o| ALBUM : "goes live as"
  RECORDING |o--o| TRACK : "is published as"
  ALBUM }o--o{ TRACK : lists
  PLAYLIST }o--o{ TRACK : lists
  PLAY }o--|| TRACK : of
  TRACK }o--o{ GENRE : "belongs to"
  RELEASE ||--o{ PROMOTION_PLAN : "is promoted by"
  OPERATOR ||--o{ REVIEW : writes
  REVIEW }o--|| RELEASE : about
  LISTENER ||--o{ REPORT : files
  LISTENER ||--o{ SUPPORT_CONVERSATION : opens
  LISTENER ||--o{ NOTIFICATION : receives
```

Sources: `apps/api/prisma/schema`, `apps/notifications-service/prisma/schema.prisma`

## Logical data model

Status: Implemented

Entities with their identifying attributes, for the path from a release draft to a playable track. The full column list is in the [entity relationship diagram](./erd.md).

```mermaid
erDiagram
  Artist ||--o{ Release : owns
  Release ||--o{ ArtistTrackDraft : holds
  Release ||--o{ ReleaseContributor : credits
  ReleaseContributor ||--o{ ReleaseSplit : receives
  Release ||--o{ ReleaseReview : gets
  Release ||--o{ ReleaseTrack : publishes
  ArtistTrackDraft |o--o| ReleaseTrack : becomes
  ReleaseTrack }o--|| Track : points_to
  Release |o--o| Album : becomes
  Album ||--o{ AlbumTrack : orders
  AlbumTrack }o--|| Track : points_to
  Track ||--o{ TrackFile : "has renditions"
  Track ||--o| TrackContentKey : "is encrypted with"
  Track ||--o{ TrackProcessingAttempt : logs

  Release {
    uuid id PK
    uuid ownerArtistId FK
    enum status
    uuid albumId FK
  }
  ArtistTrackDraft {
    uuid id PK
    uuid releaseId FK
    string isrc UK
    string audioSha256
  }
  ReleaseSplit {
    uuid contributorId PK
    enum rightType PK
    int shareBasisPoints
  }
  Track {
    uuid id PK
    enum processingStatus
    datetime publishedAt
  }
  TrackFile {
    uuid trackId FK
    int bitrate
    bool encrypted
    json fragments
  }
  TrackContentKey {
    uuid trackId PK
    string keyId
    bytes wrappedKey
  }
```

Sources: `apps/api/prisma/schema/release.prisma`, `apps/api/prisma/schema/track.prisma`, `apps/api/prisma/schema/album.prisma`

## Physical data model and ERD

Status: Implemented

The complete physical model is generated from the Prisma schemas: [entity relationship diagram](./erd.md). This overview shows how the tables group by schema file and which groups reference each other.

```mermaid
flowchart LR
  album["album.prisma"] --> artist & genre & track & user
  artist["artist.prisma"] --> genre & user
  audit["audit.prisma"] --> staff & user
  history["history.prisma"] --> track & user
  listener["listener.prisma"] --> track & user
  moderation["moderation.prisma"] --> user
  playlist["playlist.prisma"] --> track & user
  promotion["promotion.prisma"] --> artist & release
  recommendation["recommendation.prisma"] --> genre & track & user
  release["release.prisma"] --> album & artist & genre & staff & track
  support["support.prisma"] --> user
  track["track.prisma"] --> artist & genre & user
  genre["genre.prisma"]
  staff["staff.prisma"]
  user["user.prisma"]
```

Search uses `pg_trgm` GIN indexes on titles and usernames. The `vector` extension is enabled for later recommendation stages, and no column uses it yet.

Sources: `apps/api/prisma/schema`, `apps/api/prisma/migrations`

## Database topology

Status: Implemented

Two PostgreSQL instances, no replicas, no pooler. NetworkPolicies list the only pods that may connect.

```mermaid
flowchart LR
  subgraph main["StatefulSet postgres, 20 GiB volume"]
    pg[("PostgreSQL 16<br/>pgvector, pg_trgm")]
  end
  subgraph nt["StatefulSet postgres-notifications, 5 GiB volume"]
    pgn[("PostgreSQL 16<br/>one table")]
  end
  api --> pg
  worker --> pg
  aapi[admin-api] --> pg
  mig["migrate job"] --> pg
  bak["backup jobs"] --> pg
  exp["postgres-exporter<br/>pg_monitor role"] --> pg
  ns[notifications-service] --> pgn
  mign["migrate-notifications job"] --> pgn
  bak --> pgn
  pg x--x|"no foreign keys, ids only"| pgn
```

Sources: `infra/k8s/base/postgres.yaml`, `infra/k8s/base/network-policies.yaml`, `infra/k8s/components/notifications`, `infra/k8s/overlays/prod/kustomization.yaml`, `infra/k8s/monitoring`

## Cache architecture

Status: Implemented

What is cached at each hop. Audio is never cached ([ADR-0079](../0079-rendition-caching-and-abuse-signals.md)).

```mermaid
flowchart LR
  subgraph browser["Browser"]
    tq["TanStack Query<br/>30 s to 10 min"]
    sw["Service worker<br/>static assets, 60 entries, 7 days"]
    hc["HTTP cache<br/>ETag, 30 s, revalidate 60 s"]
  end
  subgraph next["web-player server"]
    nc["Next.js data cache<br/>public catalogue pages"]
  end
  subgraph api["api"]
    et["HttpCacheInterceptor"]
    cs["CacheService.wrap"]
  end
  subgraph redis["Redis"]
    ns["Namespaces with a version counter:<br/>tracks, artists, albums, search,<br/>browse, recommendations, charts<br/>60, 120 or 300 s"]
  end
  pg[("PostgreSQL")]
  tq --> hc --> et --> cs --> ns
  nc --> et
  cs -->|miss| pg
  wr["Catalogue change"] -->|"INCR version"| ns
```

Sources: `apps/api/src/infra/cache`, `apps/api/src/common/interceptors/http-cache.interceptor.ts`, `apps/web-player/public/sw.js`, `apps/web-player/src/entities`

## Storage architecture

Status: Implemented

Buckets, key prefixes and who may read them. Clients never get a bucket address for audio.

```mermaid
flowchart LR
  subgraph app["bitrate-audio bucket, application token"]
    m["masters/"]
    g["generation of a track: cmaf/{bitrate}.m4a,<br/>{lowest}-clear.m4a"]
    im["covers, avatars, backgrounds"]
  end
  subgraph bk["bitrate-backups bucket, backup token"]
    rs["postgres/ restic repository"]
    cu["audio/current/"]
    de["audio/deleted/{date}/, 30 days"]
  end
  lg["bitrate-logs bucket, Loki token, 30 days"]

  api -->|"upload"| m & im
  worker -->|"read"| m
  worker -->|"write"| g
  g -->|"through play sessions"| api
  im -->|"/static/ through the API"| api
  app -->|"rclone daily"| cu
  cu -->|"removed objects"| de
  pg[("PostgreSQL dumps")] -->|"every 6 h"| rs
  loki --> lg
```

The local cluster and the compose rollback path use SeaweedFS behind the same S3 interface.

Sources: `apps/api/src/infra/s3`, `apps/api/src/infra/storage`, `apps/api/src/modules/tracks/shared/audio-storage-keys.ts`, `apps/api/src/modules/tracks/processing/audio-encoding.ts`, `infra/backup`, `infra/observability/loki/loki-config.prod.yaml`

## Data lifecycle

Status: Implemented

How long each kind of data lives and what removes it.

```mermaid
flowchart LR
  subgraph acc["Listener account"]
    a1["Active"] -->|"user deletes"| a2["Soft deleted<br/>29 days, can restore"] -->|"account-purge, 6 h"| a3["Row and cascades removed"]
    a3 --> a4["Acceptance records<br/>3 years, unlinked"]
    a3 -->|"user.purged"| a5["Notifications removed"]
  end
  subgraph aud["Audio"]
    m1["Master"] --> m2["Renditions"] -->|"deleted or replaced"| m3["Backup copy<br/>30 days"] --> m4["Gone"]
  end
  subgraph logs["Records"]
    l1["Audit rows, 12 months"]
    l2["Support conversations,<br/>90 days after the last message"]
    l3["Metrics and logs, 30 days"]
    l4["Play sessions,<br/>track length plus 15 min"]
  end
```

Sources: `apps/api/src/modules/users/account-purge`, `apps/api/src/infra/queues/audit-retention.queue.ts`, `apps/api/src/infra/queues/support-retention.queue.ts`, `infra/backup/backup-audio.sh`, `apps/docs/docs/legal/privacy-policy.md`

## Data lineage

Status: Implemented

Where the derived numbers and lists come from.

```mermaid
flowchart LR
  ev["PlaybackEvent<br/>listenedMs, endReason, source"] --> tw["tasteWeight, set on write<br/>0.5 for radio and autoplay"]
  hi["ListeningHistory"] -->|"listening-stats, 15 min"| pc["Track.playCount<br/>Track.popularity<br/>Artist.monthlyListeners"]
  tw -->|"track-similarity, nightly"| ts["TrackSimilarity<br/>50 neighbours per track"]
  ts --> cand["Candidates"]
  fo["UserFollowedArtist"] --> cand
  tg["TasteGenre"] --> cand
  fr["Friendship and their plays"] --> cand
  pc --> cand
  ex["TasteExclusion, NotInterested"] -->|filter| cand
  cand --> rank["Weighted merge, diversity,<br/>2 per artist, 15% exploration"]
  rank --> feed["Feed, radio, similar"]
  feed --> re["RecommendationEvent<br/>impression, play, save, dismiss"]
  pc --> ch["Charts, search order, related artists"]
```

The co-listening path runs when `RECOMMENDATIONS_ENGINE=co-listening`. The default, `genre`, builds the feed from genres. Production sets it with a GitHub environment variable, and the deploy refuses any other value.

Sources: `apps/api/src/modules/recommendations`, `apps/api/src/modules/history/listening-stats.service.ts`, `apps/api/src/modules/discovery`, `apps/docs/docs/infrastructure/recommendations-rollout-runbook.md`

## Analytics architecture

Status: Partial

Product analytics runs on the same PostgreSQL. There is no warehouse and no third-party analytics SDK.

```mermaid
flowchart LR
  cl["Clients"] -->|"/me/playback-events, /history"| api
  api --> t1[("PlaybackEvent, ListeningHistory")]
  api --> t2[("RecommendationEvent")]
  api --> t3[("PromotionEvent, AiUsage")]
  t1 --> a1["Artist analytics:<br/>plays, listeners, top tracks"] --> wa["web-artists"]
  t1 --> a2["Listener stats and charts"] --> wp["web-player"]
  t1 & t3 --> a3["Operator overview and series"] --> ad["admin"]
  t1 & t2 & t3 -.-> wh[("Warehouse or columnar store")]:::planned
  dsp["Store reports"]:::planned -.-> wh
  classDef planned stroke-dasharray:5 5
```

Sources: `apps/api/src/modules/releases/artist-analytics.service.ts`, `apps/api/src/modules/admin/overview`, `apps/api/src/modules/recommendations/feedback`, `apps/api/src/modules/promotion/events`, `apps/docs/docs/strategy/tech-roadmap.md`

## Data consistency

Status: Implemented

Where data is strongly consistent, and how long the rest may lag.

```mermaid
flowchart TB
  subgraph strong["Strong, one PostgreSQL transaction"]
    s1["Release goes live:<br/>tracks, album, status, outbox row"]
    s2["Account purge and user.purged event"]
    s3["Version guard: expectedUpdatedAt, 409 on a stale edit"]
  end
  subgraph eventual["Eventual"]
    e1["Notifications: seconds,<br/>longer while the broker is down"]
    e2["Catalogue cache: dropped on change, 5 min at most"]
    e3["Play counts: 15 min"]
    e4["Similarity: 1 day"]
    e5["Sign-out in the notifications service:<br/>until the access token expires, 5 min"]
    e6["Support knowledge index: 15 min"]
  end
  s1 -->|outbox| e1
  s1 -->|version bump| e2
  s2 -->|outbox| e1
```

Sources: `apps/api/src/modules/releases/release-publishing.service.ts`, `apps/api/src/modules/users/account-purge/account-purge.service.ts`, `apps/api/src/infra/cache/cache.service.ts`, `apps/api/src/modules/history/listening-stats.consumer.ts`, `apps/notifications-service/src/auth/user-auth.guard.ts`
