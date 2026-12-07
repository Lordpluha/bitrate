# Track clips: behavior and implementation

> Status: **approved — the owner confirmed the decisions, the four clarification defaults and the
> plan in chat on 2026-12-07 ("подтверждаю - делай").** Implementation starts with stage 1. Architecture record:
> [ADR-0084](../architecture/0084-music-video-clips-as-track-attachments.md).

## Goal and boundaries

An artist attaches music video clips to a recording: either a YouTube link or an uploaded video
file. A listener opens a clip from the track and watches it. The clip pauses the audio player
and plays with its own sound.

Affected workspaces: `apps/api` (schema, releases, tracks, moderation, admin, worker),
`packages/converter`, `packages/player` (new `<bitrate-video>`), `packages/contracts`,
`apps/web-artists`, `apps/web-player`, `apps/desktop`, `apps/mobile`, `apps/admin`,
`apps/docs`, Pencil designs under `pencil/`.

Out of scope:
- a video catalogue, feed, search vertical or clip recommendations;
- providers other than YouTube;
- 1080p and above, and a CDN for video (both need a record that replaces part of ADR-0079);
- a clip shown muted in place of the cover and synced to audio;
- clips in Jam or Bitrate Connect handoff;
- downloads or offline clips.

## Observable behavior and contracts

### Model

- A recording (`ArtistTrackDraft` in a release, `Track` once published) has **0–5 clips**, ordered
  by `position`. The clip at position 0 is the **primary** clip.
- A clip has:
  - `kind`: `OFFICIAL | LYRIC | LIVE | VISUALIZER | BEHIND_THE_SCENES | OTHER`;
  - an optional `title` of at most 120 characters;
  - `source`: `YOUTUBE | UPLOAD`;
  - `durationMs`;
  - a poster image;
  - for `YOUTUBE`, a `youtubeVideoId`;
  - for `UPLOAD`, a processing state `UPLOADING → PROCESSING → READY | FAILED`.
- Proposed tables:
  - `ArtistTrackClipDraft`: a clip on a draft recording;
  - `TrackClip`: a published clip, with `moderationBlockedAt` and `deletedAt`;
  - `TrackClipFile`: one row per CMAF rendition, mirroring `TrackFile`, plus `height`;
  - `TrackClipContentKey`;
  - `TrackClipView`: a daily aggregate per clip, or an event table; chosen at the API stage.
- Storage keys:
  - masters: `clips/masters/<clipId>/<file>`;
  - renditions: `clips/<clipId>/generations/<hash16>/…`;
  - posters: in a new public image folder `clips/posters`.

### YouTube links

- Accepted URL forms:
  - `youtube.com/watch?v=`
  - `youtu.be/`
  - `youtube.com/shorts/`
  - `youtube.com/embed/`
  - `music.youtube.com/watch?v=`
  - `m.youtube.com`
  The URL must be https and at most 500 characters; the API extracts the 11-character id.
- The API checks the video through YouTube oEmbed. A private, removed or non-embeddable video is
  rejected with `CLIP_SOURCE_UNAVAILABLE`. The API stores a snapshot of the YouTube title and
  thumbnail; the thumbnail becomes the poster.
- Listener surfaces show a click-to-load facade: poster, kind and a play button. The
  `youtube-nocookie.com` iframe loads only after the click.
- A periodic sweeper re-checks published YouTube clips. A clip that became unavailable is hidden
  from listeners and the artist is notified (assumption, see Clarifications).

### Uploaded files

1. The artist asks for an upload. `POST /artists/me/releases/:id/tracks/:trackId/clips/uploads`
   validates the type (mp4/mov/webm) and declared size (≤ 4 GB) and returns presigned multipart
   part URLs for direct upload to R2 (SeaweedFS in dev). Interrupted uploads can resume.
2. `…/uploads/:uploadId/complete` finalises the upload. The API probes the file with ffprobe:
   duration ≤ 15 minutes, at least one video stream. A failed check returns
   `CLIP_DURATION_EXCEEDED` or `CLIP_UNSUPPORTED_MEDIA` and deletes the object.
3. The `video-processing` queue encodes H.264 + AAC CMAF at 480p and 720p, never upscaling, and
   extracts a poster. It encrypts the renditions with the clip key and keeps one unencrypted 720p
   rendition for WebKit (ADR-0077 phase A). The queue runs with concurrency 1 and has a
   dead-letter queue and an attempts log, like `audio-processing`.
4. The draft UI shows upload progress, then processing, then ready or failed with a retry.
   Staff review the clip from the processed renditions, never from the master.
- Abandoned multipart uploads are aborted after 24 hours. Masters are kept for re-encoding,
  like audio masters.

### Editing and review

- On a `DRAFT` release, the artist can add, edit (kind, title), reorder and delete clips. This
  reuses the release draft lock (`expectedUpdatedAt`). A release can be submitted while clips
  are still processing; review waits until they are `READY` or removed.
- `ReleaseReview` covers clips. Staff can request changes to a single clip.
- Publishing copies draft clips to `TrackClip` together with their tracks.
- On a published release:
  - adding, replacing or reordering clips is a `ReleaseChange` with the new field
    `RECORDING_CLIPS`; the live clips stay as they are until approval (ADR-0071);
  - removing a clip is immediate and needs no review.

### Listener surfaces

- **Entry points:**
  - Now Playing, desktop player bar and mobile now-playing: a "Watch clip" action when the
    current track has a clip;
  - `TrackContextMenu`: a "Clips" item;
  - album and playlist track rows: a clip badge;
  - album page: a release clips block;
  - artist page (web-player) and the public artist page (web-artists): a "Clips" section.
- **Viewer:**
  - Opening a clip pauses `<bitrate-player>` and opens the clip viewer: a modal on web and
    desktop, a full-screen route on mobile.
  - The viewer lists the track's other clips.
  - Closing the viewer, or reaching the end of the clip, leaves the audio paused and offers
    "Resume track" (assumption).
- **States:** every surface draws default, loading, processing (artist only), empty (no clips),
  error, unavailable (YouTube removed or taken down) and not-found.
- **Playing uploaded clips:**
  - `POST /clips/:id/play-sessions` returns a manifest and a token (ADR-0067);
  - `GET /clips/:id/cmaf/:height?t=` serves byte ranges;
  - `POST /clips/:id/license` serves the key.
  - Clip sessions have their own byte budget and pacing, separate from the audio limits in
    ADR-0078.
  - Web and desktop play through `<bitrate-video>`. WebKit hosts use the unencrypted 720p
    rendition.
  - Mobile plays through `expo-video`: ClearKey on Android, the unencrypted 720p rendition on
    iOS.
- **Quality:** ABR across 480p and 720p, starting at 720p. The listener's quality cap setting
  maps to 480p for the lowest audio cap.

### Analytics

- **Uploaded clips:** a view counts once per play session after 30 seconds or 50% of the clip,
  whichever comes first. The API checks it against the session.
- **YouTube clips:** only opens of the facade are counted.
- Views and opens appear as a new tile in web-artists Analytics. They never change `playCount`,
  listening history or recommendation signals.

### Moderation and operators

- `MODERATION_ENTITY_TYPES` gains `clip`. Listeners can report a clip from the viewer.
- Admin:
  - the track and release-review pages show the clips;
  - permissions `tracks:delete` and `tracks:restore` also cover clip takedown and restore;
  - the processing attempts of a clip are visible;
  - staff can reprocess a clip.
- Taking down or deleting a track hides its clips.

### Security, privacy and platform

- CSP:
  - API and web-player allow `frame-src https://www.youtube-nocookie.com`;
  - `img-src` already allows https posters;
  - desktop Tauri CSP is updated in the same way.
- iOS: clips ship behind a build flag. Before App Store submission, confirm with the
  law roadmap that in-app music clips do not count as Video Partner Program participation.
- The rights attestation (`rightsConfirmedVersion`) is extended to say the artist holds the
  rights to the clips.

### Compatibility

All additions are new tables, endpoints and enum values. Existing clients ignore the new
`clips` field on track responses. `<bitrate-player>` is unchanged.

## Acceptance and evidence

| ID | Observable criterion | Verification | Result / limitation |
|---|---|---|---|
| AC-1 | Artist adds a YouTube clip by any accepted URL form; a private, removed or non-embeddable video is rejected with `CLIP_SOURCE_UNAVAILABLE`. | API e2e with an oEmbed stub; URL parser unit tests | Pending |
| AC-2 | Artist uploads mp4/mov/webm ≤ 4 GB through presigned multipart and resumes after an interruption; > 15 min or no video stream is rejected with a named error. | API e2e on SeaweedFS; web-artists unit tests | Pending |
| AC-3 | Processing produces 480p and 720p encrypted CMAF plus an unencrypted 720p and a poster; never upscales; failures retry, then go to the DLQ. | converter tests with a fixture; worker integration test | Pending |
| AC-4 | A recording has at most 5 ordered, typed clips; position 0 is primary; draft edits use the draft lock. | API e2e | Pending |
| AC-5 | Draft clips are reviewed with the release; review waits for processing; publishing copies them to the catalogue. | API e2e over the release state machine | Pending |
| AC-6 | On a published release, add/replace/reorder is a `RECORDING_CLIPS` change visible only after approval; remove is immediate. | API e2e | Pending |
| AC-7 | Opening a clip pauses audio; closing offers "Resume track"; the viewer plays YouTube via the nocookie facade and uploads via `<bitrate-video>`. | player unit tests; web-player e2e | Pending |
| AC-8 | Uploaded clips play only under a valid clip play session; ranges outside the session, or over its budget, are refused. | API e2e | Pending |
| AC-9 | Chromium and Firefox play encrypted renditions; Safari and the iOS app play the unencrypted 720p; Android plays ClearKey. | manual matrix; `<bitrate-video>` unit tests | Pending; expo-video ClearKey not yet verified |
| AC-10 | Entry points exist in Now Playing, the context menu, track rows, album and artist pages, and the public artist page, on web-player, desktop, mobile and web-artists as listed. | e2e and visual checks | Pending |
| AC-11 | Views are counted per the 30 s / 50% rule (uploads) or per open (YouTube), shown in artist Analytics, and never change `playCount` or history. | API e2e; analytics unit tests | Pending |
| AC-12 | A listener can report a clip; staff take down and restore a single clip; track takedown hides its clips. | API e2e; admin unit tests | Pending |
| AC-13 | CSP allows only the YouTube nocookie frame origin; no other third-party frame loads before the click. | header tests; manual check | Pending |
| AC-14 | Every surface draws default, loading, processing, empty, error, unavailable and not-found states in Pencil and in code. | design review; Storybook | Pending |

## Decisions and approval

Decisions from the owner's answers in the planning interview, 2026-12-07:

- **D1.** A new ADR (0084) frames clips as track attachments and amends the vision and roadmap
  lines.
- **D2.** Both sources (YouTube link and upload) ship in one phase.
- **D3.** A separate viewing mode: audio pauses and the clip plays with its own sound.
- **D4.** Surfaces in v1: web-player, desktop, mobile and the web-artists public page.
- **D5.** Uploaded clips use the audio model: CMAF + ClearKey, through the API, under play
  sessions.
- **D6.** Clips are reviewed with the release; post-release changes go through `RECORDING_CLIPS`
  change requests; removal is immediate.
- **D7.** YouTube is the only external provider.
- **D8.** Up to 5 typed, ordered clips per recording; the first is primary.
- **D9.** The ladder is 480p and 720p only.
- **D10.** Clip views are a separate metric with an Analytics tile.
- **D11.** Mobile ships with a build flag for iOS; the Apple risk is recorded.
- **D12.** Uploads use presigned multipart to R2, limited to 4 GB, 15 minutes and mp4/mov/webm.
- **D13.** Uploaded clips play through a new `<bitrate-video>` element.
- **D14.** Entry points: Now Playing, context menu and track rows, album page, artist pages.
- **D15.** The canonical spec is this file, with the ADR, in a draft PR.

**Plan confirmation: given by the owner in chat on 2026-12-07, including the clarification defaults below.**

Clarifications, confirmed as defaults:

1. **Anonymous viewers on the public artist page.** Play sessions need a listener account.
   Assumption: YouTube clips play anonymously; uploaded clips show the poster and a "Watch on
   Bitrate" link that asks to sign in.
2. **After a clip ends.** Assumption: the audio stays paused and "Resume track" is offered, with
   no automatic resume.
3. **YouTube availability.** Assumption: a daily oEmbed re-check; an unavailable clip is hidden
   and the artist gets a notification.
4. **Android playback.** Verification gap: `expo-video` ClearKey support on Android has not been
   checked against Expo SDK 58 docs. Fallback: the unencrypted 720p rendition.

## Implementation plan

Each stage is one PR off `develop`. Stages 2–4 are sequential; 5–9 can run in parallel once
their API stage is merged.

0. **Docs.** This spec and ADR-0084; amend `vision.md`, `roadmap.md` and `product-backlog.md`
   (this PR).
1. **Designs (Pencil), before code.**
   - web-artists `release-draft` clip editor (uses `artist.lib.pen`);
   - change-request dialog;
   - admin release-review and catalog-track clip panels;
   - web-player Now Playing action, viewer modal, album and artist sections, track-row badge;
   - mobile now-playing and viewer;
   - all states from AC-14.
   Keep the prototypes in sync with the designs.
2. **API: model and YouTube.**
   - Prisma migration (clip tables and enums, `RECORDING_CLIPS`, `clip` moderation type);
   - draft clip CRUD and reorder; YouTube parser and oEmbed client; publishing copy;
   - public `clips` on track, album and artist responses; contracts regenerated.
   - TDD for AC-1, AC-4, AC-5 and AC-6.
3. **Upload and processing.**
   - `StorageService` presigned multipart (R2 and SeaweedFS);
   - upload and complete endpoints; ffprobe checks;
   - `convertVideoToCmaf` and video encryption in `@bitrate/converter`;
   - `video-processing` queue, DLQ, attempts log and stuck sweeper; abandoned-upload cleanup.
   - Covers AC-2 and AC-3; watch worker RAM and CPU.
4. **Playback.**
   - clip play sessions, rendition route, license, budget and pacing (AC-8);
   - `<bitrate-video>` in `packages/player` with Storybook (AC-9 web).
5. **web-artists.** Clip editor in `features/release-media`, change requests, Analytics tile, and
   the public page section.
6. **admin.** Clip review in release-review, clip takedown and restore, reports, processing
   attempts and reprocess (AC-12).
7. **web-player + desktop.** Entry points, viewer, CSP and report action (AC-7, AC-10, AC-13).
8. **mobile.** `expo-video` and a YouTube WebView, now-playing action, viewer, iOS build flag.
9. **Analytics.** View counting and aggregation (AC-11).
10. **Rollout.** Update the docs site and changesets; release through develop → Cut Release →
    master.

Checks are scoped per workspace, for example `pnpm --filter @bitrate/api test:unit`, the API e2e
suite, `pnpm --filter @bitrate/player test`, and `check-types` per app. Heavy runs use
`--concurrency=1-2`, and Jest runs pass `--maxWorkers`.

Risks:
- transcoding CPU and RAM on the single node;
- video traffic through the API: monitor it and plan a CDN record before 1080p;
- R2 storage for 4 GB masters;
- the Apple Video Partner clause;
- YouTube embed terms: keep YouTube branding and do not alter the player.

Rollback: the feature is additive. Hide the entry points and disable the clip endpoints; the
tables can stay.
