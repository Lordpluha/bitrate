# Design specification: Karaoke

Date: 2026-12-07

Status: Draft

Decision record: [ADR-0084](../architecture/0084-karaoke-audio-variants.md).

## Problem

Listeners cannot sing along to the catalogue. Lyrics are one plain text field
(`Track.lyrics`) that no one can write: `apps/web-artists` has no lyrics input and no DTO
writes the field. Only the desktop app understands line timings (`parseLyrics.ts`), the web
player shows unsynced lines, and the mobile app has no lyrics screen. There is no
instrumental version of any track, and the audio pipeline (BullMQ worker, ffmpeg, CMAF,
ClearKey) produces exactly one mix per track.

Karaoke is music, so it is inside the product boundary of
[ADR-0066](../architecture/0066-music-only-product-boundary.md).

## Goals

Decided with the owner on 2026-12-07:

- **Line-synced lyrics (LRC level)** for every track, written and timed by the artist in
  `apps/web-artists`, shown on web-player, desktop and mobile. This also closes
  "Lyrics display" in the [roadmap](../guides/roadmap.md).
- **An instrumental for every track that has synced lyrics.** The artist can upload
  official stems. Otherwise Bitrate makes one by ML source separation.
- **Karaoke mode in the player:** full-screen synced lyrics with a vocal level control
  (Original / Guide / Off) on web-player, desktop and mobile.
- **Available to everyone,** Free plan included. No entitlement check.

## Non-goals

- Word-level (syllable) timing and per-word highlighting. The data model leaves room for it.
- Microphone input, pitch scoring, recording or sharing a performance.
- Karaoke inside Jam. Jam itself is not built yet.
- A continuous vocal slider, key (pitch) shift and tempo change. See ADR-0084.
- Duets and multiple singers, background-vocal lines.
- Lyrics from third-party providers (Musixmatch, LyricFind). The artist is the source.
- Translation or transliteration of lyrics.

## Design

### Affected workspaces

`apps/api` (Prisma, tracks, releases, change requests, processing), new `apps/ml`
(separation worker, the one planned by [recommendations](./recommendations.md)),
`packages/converter`, `packages/player`, `packages/contracts`, `apps/web-artists`,
`apps/web-player`, `apps/desktop`, `apps/mobile`, `apps/admin` (processing status, take-down
of a karaoke version), `pencil/` and the prototypes.

### 1. Lyrics data

A new model replaces `Track.lyrics`:

```prisma
model TrackLyrics {
  trackId   String   @id @db.Uuid
  language  String?  // BCP 47, may differ from Track.language
  text      String   @db.Text // plain text, one line per lyric line, always present
  lines     Json?    // [{ startMs: number, text: string }], null = not synced
  source    LyricsSource // ARTIST | IMPORTED
  updatedAt DateTime @updatedAt
  updatedBy String?  @db.Uuid // artist member who saved them
}
```

- `lines` sorted by `startMs`, strictly increasing, inside `[0, duration)`. An empty `text`
  entry is an instrumental break and shows the countdown (see 5).
- A line's end is the next line's start. The last line ends at the track's end. There are
  no explicit end times in v1, so word-level timing can later add `words` to a line without
  a migration of the existing rows.
- `Track.lyrics` is migrated into `TrackLyrics.text` and then dropped in a later release
  (expand/contract).
- **LRC import and export:** `[mm:ss.xx]` lines are parsed into `lines`. Tags
  (`[ar:]`, `[ti:]`, `[offset:]`) are read and `offset` applied. Desktop's `parseLyrics.ts`
  moves into a shared package and becomes the one parser.

**API:**

- `GET /tracks/:id/lyrics` returns `{ text, lines | null, language }`, `404` when there are
  none. It is cacheable and separate from the track payload, so lists stay small.
- The track entity gets `hasLyrics`, `hasSyncedLyrics` and `karaoke` (see 3).
- Artists write lyrics through the release workspace. While the release is `DRAFT` they are
  saved directly. After publication a change is a **change request**
  ([ADR-0071](../architecture/0071-reviewed-changes-to-published-releases.md)): this spec
  adds `LYRICS` as a change kind, which the
  [release change requests](./release-change-requests.md) spec lists as out of scope today.

### 2. Artist lyrics editor (`apps/web-artists`)

Inside the track step of the release workspace:

1. **Text:** paste or type the lyrics, or import a `.lrc` file.
2. **Sync:** the track plays and the artist presses Space (or taps) at the start of each line.
   Every line can then be nudged by ±100 ms, re-tapped from any line, or have its time
   typed. Playback can be slowed to 0.75×.
3. **Preview:** the lyrics play back the way listeners will see them.

Unsynced lyrics are allowed: listeners get the plain text, and there is no karaoke.

### 3. Instrumental and audio variants

Decision: [ADR-0084](../architecture/0084-karaoke-audio-variants.md). In short:

- A track can have three **audio variants**: `ORIGINAL` (today's files), `INSTRUMENTAL`
  (no lead vocal) and `GUIDE` (instrumental plus the vocal at −12 dB). They are pre-mixed on
  the server and stored as ordinary CMAF renditions. `TrackFile` gets a `variant` column, and
  the unique key becomes `(trackId, format, bitrate, encrypted, variant)`.
- Karaoke variants are encoded only at 192 kbps (encrypted plus the unencrypted fallback),
  under the track's existing content key (ADR-0077).
- **Sources of the stems,** in order:
  1. **Artist stems:** in the track step the artist may upload an official instrumental and,
     optionally, an a cappella. They must match the master's duration within 50 ms. Without
     the a cappella, `GUIDE` is made from the master and the instrumental.
  2. **ML fallback:** otherwise `apps/ml` separates the master into vocals and accompaniment
     (Demucs `htdemucs`, two stems, CPU) and the API worker builds the variants from them.
- A new BullMQ queue `karaoke-separation` (concurrency 1, lowest priority) is consumed by
  `apps/ml`. It runs after publication and once the track has synced lyrics. The existing
  audio worker mixes and packages the variants. Separation never blocks a release from
  going live.
- **Track fields:**
  `karaoke: { status: NONE | PENDING | READY | FAILED | DISABLED, source: ARTIST | ML | null }`.
  The track is **karaoke-ready** when it has synced lyrics and `status = READY`.
- **Rights:** the artist can switch karaoke off for a track. That deletes the variants and
  sets `DISABLED`. ML versions are made only for tracks whose artist accepted the Artist
  Agreement revision that grants this (see Risks). An operator can take down the karaoke
  version alone in `apps/admin`.
- **Backfill:** a one-off job queues already published tracks that have synced lyrics,
  rate-limited so the single k3s node keeps its headroom.

### 4. Player (`packages/player`, mobile engine)

- `<bitrate-player>` gets a `variant` property (`original | guide | instrumental`), with
  `original` as the default. Changing it reopens the stream of the other variant at the
  current position with the same key. The audible gap target is under 300 ms. The
  variant is kept per session, not per track. While karaoke mode is on, every karaoke-ready
  track in the queue plays in the chosen variant. Other tracks play their original and show
  "No karaoke version".
- Mobile (`react-native-track-player`) replaces the current queue item with the variant's
  URL and seeks to the current position.
- Playback events (`POST /me/playback-events`) carry `variant`. A karaoke play is still a
  play for history, counts and artist statistics. Recommendations weight it like any other
  chosen play.
- Bitrate Connect saves the variant with the player state, so moving to another device keeps
  karaoke mode.

### 5. Karaoke mode (listener UI)

Entry points: a mic button in now playing and the player bar, shown only for karaoke-ready
tracks, and a "Karaoke" badge on track rows.

- Full-screen lyrics. The current line is large and lit, the next line is visible, and past
  lines fade.
- A countdown (three dots) before the first line and before every instrumental break longer
  than 5 s.
- Vocal level as a segmented control: **Original · Guide · Off**.
- A lyric line can be tapped to seek to it.
- Built from DS components on the existing lyrics screens. The web-player uses a bento tile
  for lyrics. Bitrate keeps one palette and three themes.

The plain lyrics screen (no karaoke) gets line sync on web-player and mobile with the same
shared parser.

**States to design** (all clients): loading lyrics; no lyrics; lyrics unsynced (plain text,
mic button hidden); karaoke version processing; karaoke unavailable for this track (in a
karaoke queue); variant switch failed (falls back to `original` with a toast); offline;
karaoke disabled by the artist; take-down.

### 6. Artist UI states (`apps/web-artists`)

Lyrics: empty, text only, synced, change request pending, rejected. Karaoke: off,
waiting for synced lyrics, processing, ready (with preview of all three variants),
failed (retry), stems rejected (duration mismatch, wrong format), taken down.

### Delivery stages

Designs and the prototype come first in each stage. The Pencil `.pen` files and the HTML
prototypes change together.

1. **Synced lyrics:** `TrackLyrics`, migration, shared LRC parser, `GET /tracks/:id/lyrics`,
   web-artists editor, `LYRICS` change requests, synced display on web-player, desktop and
   mobile.
2. **Audio variants:** `TrackFile.variant`, artist stems upload, mixing and packaging in the
   audio worker, the player's `variant`, the mobile engine.
3. **ML fallback:** `apps/ml` worker, `karaoke-separation` queue, backfill, admin status.
4. **Karaoke mode:** the listener UI on all clients, playback event `variant`, Connect.

Stages 1 and 2 ship independently. Karaoke mode (4) needs 1 and at least the artist-stems
part of 2.

## Acceptance criteria

- [ ] An artist pastes lyrics, taps them in sync, and listeners see the current line
      highlighted on web-player, desktop and mobile, within 100 ms of the artist's timing.
- [ ] Importing a `.lrc` file and exporting it again gives the same timings.
- [ ] After publication, a lyrics edit waits for staff approval and the old lyrics stay live.
- [ ] A track with artist stems becomes karaoke-ready without ML.
- [ ] A track without stems becomes karaoke-ready after ML separation, with no change to its
      release status, and the artist can preview and switch it off.
- [ ] Switching Original → Guide → Off during playback keeps the position and leaves under
      300 ms of silence. It works with ClearKey and with the unencrypted fallback.
- [ ] Free and Premium listeners get the same karaoke features.
- [ ] Turning karaoke off for a track removes its variants from storage and the mic button
      from all clients.
- [ ] Separation runs one job at a time and never pushes the node over its memory budget.
- [ ] Every listed state exists in Pencil and in the prototype before its code is merged.

## Risks

- **Rights to ML derivatives.** An instrumental made by separation is a derivative of the
  recording. Mitigation: a new Artist Agreement revision that grants it, opt-out per
  track, no ML versions for artists on older revisions, and operator take-down.
  **Needs a legal check before stage 3.**
- **Load on the single node.** Demucs on CPU uses several GB of RAM and roughly the track's
  length or more in CPU time. Mitigation: concurrency 1, lowest priority, a k8s memory limit,
  a rate-limited backfill, and only tracks with synced lyrics. Measure on stage 3's first
  batch before running the backfill.
- **Separation quality.** Vocal bleed and artefacts. Mitigation: the artist previews it and
  can turn it off or upload stems. Two-stem `htdemucs` is the quality baseline. A model
  upgrade re-queues only ML-sourced tracks.
- **Storage.** Two more variants at 192 kbps, each encrypted and unencrypted, add about 1.2×
  the original's storage per karaoke-ready track. R2 has no egress fee, so the cost is
  storage only.
- **Few synced lyrics.** Karaoke needs artists to time their lyrics. Mitigation: a fast tap
  editor, LRC import, and a nudge in web-artists for tracks with plain lyrics. Automatic
  line alignment from the separated vocal is a possible follow-up.

## Alternatives considered

- **Word-level timing in v1:** the best karaoke feel, but every artist would need forced
  alignment plus manual correction. Deferred. The line model can grow `words`.
- **Instrumental only from artists:** simple and legally clean, but almost no catalogue
  coverage.
- **ML for the whole catalogue regardless of lyrics:** spends CPU on tracks no one can sing.
- **Karaoke as a Premium feature:** rejected by the owner. It stays free.
- **A continuous vocal slider mixed on the client:** see ADR-0084.
