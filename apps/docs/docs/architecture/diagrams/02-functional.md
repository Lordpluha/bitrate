---
sidebar_position: 2
verified_commit: da885e0c1
---

# Functional and business architecture

## Use cases

Status: Implemented

Who can do what. Every use case has at least one route in the API.

```mermaid
flowchart LR
  L([Listener])
  A([Artist])
  O([Operator])
  G([Guest])

  subgraph play["Listening"]
    u1(["Browse public artist and album pages"])
    u2(["Search the catalogue"])
    u3(["Play a track"])
    u4(["Manage playlists and likes"])
    u5(["Follow artists and users, add friends"])
    u6(["Tune taste and exclusions"])
    u7(["Resume on another device"])
  end
  subgraph ws["Releasing"]
    u8(["Prepare a release"])
    u9(["Submit for review"])
    u10(["Publish now or as a premiere"])
    u11(["Request changes to a live release"])
    u12(["Generate a promotion plan"])
    u13(["Read analytics"])
  end
  subgraph run["Operating"]
    u14(["Review releases and changes"])
    u15(["Handle reports"])
    u16(["Answer support"])
    u17(["Manage staff and roles"])
    u18(["Reprocess or take down tracks"])
    u21(["Read the questions the assistant could not answer"])
  end
  u19(["Ask the support assistant"])
  u20(["File a report"])

  G --- u1 & u19
  L --- u1 & u2 & u3 & u4 & u5 & u6 & u7 & u19 & u20
  A --- u8 & u9 & u10 & u11 & u12 & u13 & u19
  O --- u14 & u15 & u16 & u17 & u18 & u21
```

Sources: `apps/api/src/modules`, `apps/web-player/src/app`, `apps/web-artists/src/routes`, `apps/admin/src/app/app.routes.ts`

## Business capabilities

Status: Partial

Capabilities by audience. Dashed ones have a schema, an interface or a placeholder screen, but do not work yet.

```mermaid
flowchart TB
  subgraph artist["Artist business (primary audience)"]
    direction LR
    c1["Release management"] ~~~ c2["Rights and splits"] ~~~ c3["Promotion planning"] ~~~ c4["Analytics on Bitrate"] ~~~ c5["Store distribution"]:::planned
  end
  subgraph listener["Listening"]
    direction LR
    c6["Catalogue and search"] ~~~ c7["Protected streaming"] ~~~ c8["Recommendations"] ~~~ c9["Social"] ~~~ c10["Offline playback"]:::planned
  end
  subgraph operate["Operations"]
    direction LR
    c11["Release review"] ~~~ c12["Moderation"] ~~~ c13["Support"] ~~~ c14["Staff access"] ~~~ c15["Audit"]
  end
  subgraph platform["Platform"]
    direction LR
    c16["Identity"] ~~~ c17["Audio processing"] ~~~ c18["Notifications"] ~~~ c19["Observability"] ~~~ c20["Payments"]:::planned
  end
  artist ~~~ listener ~~~ operate
  operate -->|"all three rest on"| platform
  classDef planned stroke-dasharray:5 5
```

Sources: `PRODUCT.md`, `apps/api/prisma/schema/listener.prisma`, `apps/api/src/modules/releases/distribution`

## Activity

Status: Implemented

One playback, from pressing play to the stored listening signal.

```mermaid
flowchart TB
  s([Press play]) --> sess["Open a play session"]
  sess --> q1{"Track public and converted?"}
  q1 -- no --> e1([Show a playback error])
  q1 -- yes --> q2{"120 different tracks<br/>in 10 minutes?"}
  q2 -- yes --> e2([429 with Retry-After])
  q2 -- no --> man["Manifest and token"]
  man --> q3{"MSE and ClearKey cbcs<br/>available?"}
  q3 -- yes --> enc["Encrypted renditions,<br/>license request"]
  q3 -- no --> clr["Clear lowest bitrate"]
  enc --> buf["Fetch fragments,<br/>keep 30 s buffered"]
  clr --> buf
  buf --> q4{"Ahead of real time?"}
  q4 -- yes --> wait["Wait and retry"] --> buf
  q4 -- no --> pl["Play"]
  pl --> q5{"Track ended?"}
  q5 -- no --> buf
  q5 -- yes --> rec["Send playback event"]
  rec --> nxt(["Start the prefetched next track"])
```

Sources: `apps/api/src/modules/tracks/playback`, `packages/player/src/engine/cmaf`, `apps/web-player/src/widgets/Player/model`

## BPMN

Status: Implemented

The release process across four lanes, in BPMN style: circles are events, diamonds are gateways.

```mermaid
flowchart TB
  subgraph lane1["Artist"]
    st((Start)) --> dr["Fill the draft:<br/>tracks, cover, genres,<br/>credits, splits"]
    dr --> g1{"Ready?"}
    g1 -- "blockers" --> dr
    g1 -- "yes" --> sub["Submit"]
    rev["Revise"] --> dr
    pub["Publish"] --> g3{"Premiere date<br/>ahead?"}
  end
  subgraph lane2["Operator"]
    chk["Listen and review"] --> g2{"Decision"}
  end
  subgraph lane3["API"]
    timer(("Delayed job"))
    mat["Create catalogue tracks"]
    done["One transaction: publish tracks,<br/>create album, record event"]
  end
  subgraph lane4["Worker"]
    conv["Convert and encrypt each track"] --> g4{"All ready?"}
  end
  sub --> chk
  g2 -- "changes requested" --> rev
  g2 -- "approved" --> pub
  g3 -- "yes" --> timer --> mat
  g3 -- "no" --> mat
  mat --> conv
  g4 -- "yes" --> done --> fin((Live))
  g4 -- "a track failed" --> fail(("Publish failed"))
  fail -- "operator retries" --> mat
```

Sources: `apps/api/src/modules/releases/releases.service.ts`, `apps/api/src/modules/releases/release-publishing.service.ts`, `apps/api/src/modules/releases/release-readiness.ts`, `apps/api/src/modules/admin/releases`

## State machines

Status: Implemented

The release lifecycle ([ADR-0062](../0062-release-publishing-and-track-visibility.md)). Every transition is a conditional update on the current status, so two concurrent actions cannot both win.

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SUBMITTED: submit
  SUBMITTED --> DRAFT: withdraw
  SUBMITTED --> READY: operator approves
  SUBMITTED --> REJECTED: operator requests changes
  REJECTED --> DRAFT: revise
  READY --> SCHEDULED: publish with a future date
  SCHEDULED --> READY: cancel premiere
  READY --> PUBLISHING: publish now
  SCHEDULED --> PUBLISHING: premiere time
  PUBLISHING --> RELEASED: every track ready
  PUBLISHING --> PUBLISH_FAILED: a track failed for good
  PUBLISH_FAILED --> PUBLISHING: operator retries
  RELEASED --> UNPUBLISHED: artist or operator
  UNPUBLISHED --> RELEASED: artist, unless an operator took it down
```

Track processing:

```mermaid
stateDiagram-v2
  [*] --> PROCESSING: upload
  PROCESSING --> READY: renditions published
  PROCESSING --> FAILED: gave up
  FAILED --> PROCESSING: reprocess
  READY --> PROCESSING: replace or reprocess
```

A track fails after 5 attempts, or when the sweep finds it in PROCESSING for 90 minutes with no live job.

Support conversation:

```mermaid
stateDiagram-v2
  [*] --> bot
  bot --> bot: user message
  bot --> waiting_operator: handoff
  waiting_operator --> operator: operator reply
  waiting_operator --> resolved: resolve
  operator --> operator: message or reply
  operator --> resolved: resolve
  resolved --> bot: user message
```

Promotion step:

```mermaid
stateDiagram-v2
  [*] --> SUGGESTED
  SUGGESTED --> APPROVED: approve
  SUGGESTED --> EDITED: edit
  SUGGESTED --> REJECTED: reject
  APPROVED --> EDITED: edit
  APPROVED --> REJECTED: reject
  APPROVED --> DONE: done
  EDITED --> REJECTED: reject
  EDITED --> DONE: done
```

Store delivery. The transitions are coded, but no partner is connected, so nothing enters this machine yet:

```mermaid
stateDiagram-v2
  [*] --> SUBMITTED
  SUBMITTED --> ACCEPTED
  SUBMITTED --> FAILED
  ACCEPTED --> LIVE
  ACCEPTED --> FAILED
  LIVE --> TAKEN_DOWN
  FAILED --> SUBMITTED
  TAKEN_DOWN --> SUBMITTED
```

Sources: `apps/api/prisma/schema/release.prisma`, `apps/api/src/modules/releases/release-publishing.service.ts`, `apps/api/src/modules/releases/releases.service.ts`, `apps/api/src/modules/tracks/processing`, `packages/support-core/src/conversation/transition.ts`, `apps/api/src/modules/promotion/plans/step-transitions.ts`, `apps/api/src/modules/releases/distribution/delivery-state.ts`

## User journey

Status: Partial

The steps come from the product. The scores are an estimate read from the code (number of steps, waiting, unfinished parts), not user research.

```mermaid
journey
  title First release of an independent artist (scores are estimates)
  section Join
    Register and verify email: 3: Artist
    Accept the artist agreement: 3: Artist
  section Prepare
    Upload masters: 4: Artist
    Add cover, genres, credits: 3: Artist
    Fill splits to 100 percent: 2: Artist
  section Review
    Submit and wait: 2: Artist, Operator
    Fix requested changes: 2: Artist
  section Go live
    Schedule the premiere: 5: Artist
    Share the public page: 4: Artist, Listener
  section After
    Follow the promotion plan: 4: Artist
    Read plays and listeners: 4: Artist
```

Sources: `PRODUCT.md`, `apps/web-artists/src/routes`, `apps/api/src/modules/releases/release-readiness.ts`

## User flow

Status: Implemented

Screens of the web player and the rule that decides which one opens. The guard checks only that a session cookie is present; the API decides whether it is valid.

```mermaid
flowchart TB
  in([Open a URL]) --> g{"Session cookie?"}
  g -- "no, public catalogue" --> pub["/artist/:username, /album/:id"]
  g -- "no, player route" --> login["/auth/login"]
  g -- "yes, public catalogue" --> twin["Same page inside /main"]
  g -- "yes" --> home["/main"]
  land["/ landing"] --> login & reg["/auth/registration"]
  reg --> ver["/verify-email"] --> login
  login --> tfa{"2FA on?"}
  tfa -- yes --> t2["/auth/login/2fa"] --> home
  tfa -- no --> home
  login --> fp["/auth/forgot-password"] --> rp["/auth/reset-password"] --> login
  home --> first{"First visit?"}
  first -- yes --> taste["Taste picker"] --> feed["Feed"]
  first -- no --> feed
  home --> search["Search"] & lib["Library"] & charts["Charts"] & friends["Friends"] & notif["Notifications"] & set["Settings"]
  lib --> pl["Playlist"] & liked["Liked songs"]
  search --> art["Artist"] --> alb["Album"]
  pl & alb & feed --> now["Now playing, queue, lyrics"]
```

Sources: `apps/web-player/src/app`, `apps/web-player/src/proxy.ts`, `apps/web-player/src/shared/routes`

## Domain model

Status: Implemented

Main aggregates and the words the product uses for them.

```mermaid
classDiagram
  class Listener
  class Artist
  class Staff
  class Role
  class Release {
    status
    scheduledAt
    upc
  }
  class Recording["ArtistTrackDraft (recording)"] {
    audioSha256
    isrc
  }
  class Contributor
  class Split {
    rightType
    shareBasisPoints
  }
  class Track {
    processingStatus
    publishedAt
  }
  class Rendition["TrackFile (rendition)"] {
    bitrate
    encrypted
  }
  class ContentKey
  class Album
  class Playlist
  class PlaybackEvent
  class PromotionPlan
  class Step
  class Conversation
  class Ticket

  Artist "1" o-- "*" Release : owns
  Release "1" *-- "*" Recording
  Release "1" *-- "*" Contributor
  Contributor "1" *-- "*" Split
  Release "1" --> "0..1" Album : goes live as
  Recording "0..1" --> "1" Track : published as
  Track "1" *-- "1..4" Rendition
  Track "1" *-- "0..1" ContentKey
  Album "1" o-- "*" Track
  Listener "1" o-- "*" Playlist
  Playlist "1" o-- "*" Track
  Listener "1" --> "*" PlaybackEvent
  PlaybackEvent "*" --> "1" Track
  Release "1" --> "*" PromotionPlan : versions
  PromotionPlan "1" *-- "*" Step
  Listener "0..1" --> "*" Conversation
  Conversation "1" *-- "0..1" Ticket
  Staff "*" --> "1" Role
  Staff "1" --> "*" Release : reviews
```

Sources: `apps/api/prisma/schema`
