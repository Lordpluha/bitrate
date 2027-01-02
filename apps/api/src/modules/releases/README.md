# Artist release drafts

The first Release Workspace API slice uses the existing `Release` schema and the
single-owner policy in [ADR-0052](../../../../docs/docs/architecture/0052-artist-release-workspace-foundation.md).
All endpoints require an authenticated artist session through `ArtistAuth`; a credit or
contributor relationship does not grant workspace access.

| Endpoint | Behavior |
| --- | --- |
| `POST /api/v1/artists/me/releases` | Creates a `DRAFT` owned by the authenticated artist. |
| `GET /api/v1/artists/me/releases?page=1&limit=20` | Lists that artist's active workspaces, newest first, with `{ data, total, page, limit }`. |
| `GET /api/v1/artists/me/releases/:id` | Reads one owned active workspace, including its edit version. |
| `GET /api/v1/artists/me/releases/:id/workspace` | Reads summary, active linked recording metadata, optional schedule and credited participants; each relation preview is capped at 50. |
| `POST /api/v1/artists/me/releases/:id/contributors` | Adds a name and unique roles to an owned DRAFT using expectedUpdatedAt; credit and release version persist in one transaction. |
| `GET /api/v1/artists/me/releases/:id/contributors/:contributorId` | Reads exactly one credit and current release version within the owned active release. |
| `PATCH /api/v1/artists/me/releases/:id/contributors/:contributorId` | Corrects a DRAFT credit's name/roles with expectedUpdatedAt, preserving its identity, artist link and splits. |
| `PATCH /api/v1/artists/me/releases/:id` | Updates title, type, planned date and/or optional UPC of an owned `DRAFT`, requiring the previously read `updatedAt`. |
| `PATCH /api/v1/artists/me/releases/:id/rights` | Replaces the master owner and both rights confirmations of a DRAFT. |
| `PUT /api/v1/artists/me/releases/:id/splits` | Replaces one right type's shares (≤ 100% in a draft); clears the accuracy confirmation. |
| `PATCH /api/v1/artists/me/releases/:id/tracks/:trackId` | Renames an owned recording on the DRAFT, sets or clears its optional ISRC, and/or replaces its 1–3 genres. |
| `GET /api/v1/artists/me/genres` | Lists the admin-managed genre catalogue (`id`, `slug`, `name`) by name. |
| `POST /api/v1/artists/me/releases/:id/submit` | Re-checks readiness and moves DRAFT → SUBMITTED (Bitrate review only); blockers return 422. |
| `POST /api/v1/artists/me/releases/:id/withdraw` | Returns SUBMITTED → DRAFT. |
| `GET /api/v1/artists/me/music/counts` | Counts the artist's active private recordings and releases. |
| `GET /api/v1/artists/me/music/tracks` | Lists private preparation recordings, with artwork, version, duration, status and optional owned release. |
| `GET /api/v1/artists/me/music/releases` | Lists release summaries with artwork and active track counts. |

Create input:

```json
{ "title": "My first release", "type": "SINGLE" }
```

`title` is trimmed and must contain 1–255 characters. `type` is optional and defaults
to `SINGLE`; `ALBUM`, `EP` and `COMPILATION` are also accepted. Unknown fields, including ownership
and status overrides, return 400. Pagination accepts positive integers, with a maximum
of 100 items per page. Unsupported query fields return 400.

Responses contain summary metadata only and use `Cache-Control: private, no-store`.
Lists exclude soft-deleted releases and apply the same owner filter to the count.
Creating a draft does not require tracks, a UPC, participants, splits, territories or
a scheduled date. It does not publish an album or send anything to a distributor.

Rights, splits, identifiers and submission follow
[ADR-0059](../../../../docs/docs/architecture/0059-release-rights-and-review-submission.md):
credit changes clear both confirmations, UPC/ISRC are optional notices rather than
blockers, and the workspace response includes `rights`, `splits` and `readiness`.

Edit input (copy `expectedUpdatedAt` from the latest GET response):

```json
{ "title": "Updated title", "type": "EP", "expectedUpdatedAt": "2026-10-03T10:00:00.000Z" }
```

At least one editable field is required. Ownership, active state, `DRAFT` status and
version are checked atomically in the write. Changed/non-draft workspaces return 409;
missing, deleted and other artists' workspaces all return 404. The client preserves
entries after errors and reloads the latest version when the form is reopened. There
are no automatic mutation retries. This slice needs no additional migration.

The workspace response includes `trackDrafts`, ordered existing `tracks`,
`participants`, `trackCount` and `participantCount`. Totals apply the same active
filters as the previews; they can exceed the bounded arrays. Private recordings
also require the same owner. Credited participants expose only ID, display name and
roles; recording source/playback URLs and account credentials are not included.
Missing, foreign and deleted releases return the same 404; malformed IDs return 400.
Credited participants can be added to an owned DRAFT with
`POST /api/v1/artists/me/releases/:id/contributors`: name, at least one unique existing role,
and the release's `expectedUpdatedAt`. The release version and new credit are
saved in one transaction; rejected writes persist neither change. Foreign/deleted
releases return 404, stale/non-DRAFT writes 409. Credits do not grant membership
or alter existing credits/splits. Editing uses GET/PATCH on the individual credit
with the same strict fields and transaction/version guard. Legacy empty role lists
can be read and corrected; writes require at least one role. A missing credit or
failed credit write also rolls back the release version. Removal and rights remain
future slices.
See [ADR-0057](../../../../docs/docs/architecture/0057-owned-release-contributor-addition.md).
For credit correction see [ADR-0058](../../../../docs/docs/architecture/0058-owned-release-contributor-editing.md).
For workspace reading see
[ADR-0055](../../../../docs/docs/architecture/0055-owned-release-workspace-view.md).

PATCH also accepts an optional
`scheduledAt` ISO 8601 instant with milliseconds and an explicit timezone, or `null`
to clear the plan. Omitted fields are preserved. The existing atomic owner, active,
DRAFT and version predicates apply to schedule edits. Saving a plan never submits
review, changes lifecycle status or starts external delivery. Years are bounded to
1–9999 UTC; date-only and timezone-less values are rejected. Past dates are allowed
for draft preparation; delivery-specific lead-time rules are not introduced here.
See [ADR-0056](../../../../docs/docs/architecture/0056-owned-release-schedule-editing.md).

The artist portal's Create release dialog saves a title/type draft through POST, then
opens Music / Releases. Music provides tracks and releases views, recoverable
loading/error/empty states and details with **Edit draft** for title/type. Artwork,
recording editing, deleting, membership
mutations, credit removal, rights and submission validation belong to subsequent slices.

Running against PostgreSQL requires the previously introduced release-foundation
migration and `20261003120000_artist_music_catalogue` to be applied. The latter adds
private `ArtistTrackDraft` metadata and optional release artwork/demo flags. Its
compound release/owner foreign key rejects cross-artist recording links; duration
must be nonnegative. Public `Track` records and publication processing are unchanged.
See [ADR-0053](../../../../docs/docs/architecture/0053-private-artist-music-catalogue.md).

Catalogue lists accept `page`, `limit`, `search` (up to 100 characters), `status`,
`type`, and `sort` (`updated`, `title`, `oldest`). Track `type` means recording version;
release `type` means release format. Filters combine; counts are unfiltered. Unknown
query fields and unsupported enum values return 400. Sorting includes an ID tie-breaker.

The opt-in seed `src/infra/seeds/artist-music-demo.sql` requires a psql variable
`artist_username`. Run against the intended local development database, after migrations:

```bash
psql "$LOCAL_DEVELOPMENT_DATABASE_URL" -v ON_ERROR_STOP=1 -v artist_username=<artist-username> -f apps/api/src/infra/seeds/artist-music-demo.sql
```

It transactionally adds six illustrative private recordings and two demo releases,
preserves existing workspaces and skips existing demo rows on repeat execution. It
does not create accounts, change credentials or insert public tracks. Demo preview
URLs resolve to the artist portal's identified synthetic sample audio.

## Artwork and master audio

`ReleaseMediaController` handles files for an owned DRAFT; every write carries
`expectedUpdatedAt` and goes through the same atomic owner/DRAFT/version lock.

| Route | Purpose |
| --- | --- |
| `PUT /artists/me/releases/:id/cover` | Multipart `cover` (JPEG/PNG/WebP, 20 MB, magic-byte checked) |
| `DELETE /artists/me/releases/:id/cover` | Removes the artwork |
| `POST /artists/me/releases/:id/tracks` | Multipart `audio` + `title`: creates a recording from a master |
| `PUT /artists/me/releases/:id/tracks/:trackId/audio` | Replaces the master of a recording |
| `DELETE /artists/me/releases/:id/tracks/:trackId` | Removes a recording, its master and its ISRC |
| `GET /artists/me/releases/:id/tracks/:trackId/audio` | Owner-only playback with HTTP Range |

Covers are public images under `releases/covers` and are stored on `Release.cover` as
`/static/...` paths, like avatars. Masters (WAV, FLAC, MP3, OGG up to 512 MB) stream to
the private upload directory, then into the object store under `release-masters/`; the
key never leaves the API. Files are written before the transaction and deleted again
when it fails, and replaced files are deleted after the commit. Audio changes clear the
accuracy confirmation. Readiness blocks submission without artwork (`COVER_MISSING`) or
without a master for each draft recording (`TRACK_AUDIO_MISSING`). Uploading publishes
and delivers nothing.

## Recording genres

Genres belong to recordings, not to the release. `genreIds` on the recording PATCH takes 1–3
unique catalogue IDs and replaces the set; an unknown ID returns 400
(`errors.release.genre_unknown`) and reused compilation recordings keep their catalogue
genres (409, `COMPILATION_TRACK_LOCKED`). Each uploaded recording without a genre blocks
submission (`TRACK_GENRES_MISSING`). Publishing copies the genres to the catalogue track when
it is created, and the album gets the union of its tracks' genres at go-live, so genre
browse, search and recommendations pick the release up. The catalogue itself is seeded by
the `recording_genres` migration and edited by admins. Spec:
[release-genres](../../../../docs/docs/specs/release-genres.md).

`GET /artists/me/releases/:id/tracks/:trackId/genre-suggestions` suggests up to three
catalogue genres the recording does not have yet, strongest evidence first: the genre tag
written into the uploaded master (`FILE_TAG`, read with music-metadata when the master is
stored and kept raw in `ArtistTrackDraft.embeddedGenres`), what the audio model heard in the
master (`AUDIO_ANALYSIS`, filled by the transcode worker when `GENRE_DETECTION_ENABLED` is on;
see `genre-detection/`), the genres of the release's other
recordings (`RELEASE`), then the artist's most-used genres on other drafts and credited
tracks (`ARTIST_HISTORY`). Tags match a catalogue genre by slug or name, else by their most
specific known suffix ("Future House" → House). Nothing is applied; the workspace shows the
suggestions as chips. Spec: [genre-suggestions](../../../../docs/docs/specs/genre-suggestions.md).

## Changes after publication

`ReleaseChangesController` serves `GET|POST /artists/me/releases/:id/changes` and
`POST /artists/me/releases/:id/changes/:requestId/withdraw`. A `RELEASED` release, or one the
artist took offline, accepts a request with a new title, a new cover (multipart `cover`) and new
titles for recordings first published in it (`recordings`, a JSON array of `{ id, title }`). The
live release is untouched until staff approve each change through
`ReleaseChangeReviewService` (operator routes under `/admin/release-changes`); approval updates
the release, its album and its catalogue tracks through their owners, and a rejection carries a
Markdown reason. One change per title, cover or recording may be pending (409,
`errors.release.change_already_pending`). A proposed cover stays in `releases/pending-covers/`
until approval. Deletion and a Bitrate takedown cancel pending changes. Decision:
[ADR-0071](../../../../docs/docs/architecture/0071-reviewed-changes-to-published-releases.md);
spec: [release-change-requests](../../../../docs/docs/specs/release-change-requests.md).

## Release tasks

`ReleaseTasksController` manages preparation tasks of an owned release:
`GET|POST /artists/me/releases/:id/tasks` and `PATCH|DELETE /artists/me/releases/:id/tasks/:taskId`.
`ArtistTasksController` serves `GET /artists/me/tasks`, the artist-wide paginated list behind
the Tasks page, with an `OPEN` filter and counts per status plus overdue.

Tasks are planning notes, not release data: they stay editable in every release status and
never bump the release version or clear confirmations. Each write carries the task's own
`expectedUpdatedAt` (409 when it changed, 404 when it is gone). An assignee must be a
participant credited on the same release; credits still grant no account access, so this is
the single-owner stand-in for collaboration roles. Setting `DONE` records `completedAt`.

## Delivery plan and distribution

`GET /artists/me/releases/:id/delivery` returns the plan (stores in `ReleaseDestination`, territories in
`ReleaseTerritory`, where no rows means worldwide) and a state per store.
`PUT /artists/me/releases/:id/delivery-plan` replaces the plan of a DRAFT under the version lock;
`GET /artists/me/distribution` lists every release for the Distribution page.

The single partner sits behind `DISTRIBUTION_ADAPTER` (`distribution/distribution-adapter.ts`).
Until one is confirmed (#248) it is bound to `NotConnectedDistributionAdapter`, so every
store reads `NOT_CONNECTED` and nothing can be sent. Partner reports go through
`ReleaseDeliveryService.recordReceipts`, which only applies transitions allowed by
`distribution/delivery-state.ts` (SUBMITTED → ACCEPTED → LIVE → TAKEN_DOWN, FAILED and
re-submission). A store reads PENDING, LIVE, FAILED or TAKEN_DOWN only from such a report.

## Artist dashboard

`GET /artists/me/dashboard` returns the returning-artist summary in one request: the current
release (most recently updated in-progress release) with its blocker count, attention items
(drafts with blockers, requested changes, overdue tasks), catalogue counts, the next planned
dates and the next open tasks. It reads saved data only and implies no listening figures.

`test/migrations/artist-music-catalogue.sql` checks valid-owner links, cross-owner
rejection and nonnegative duration in a transaction that always rolls back.

From the repository root, run the isolated HTTP tests (Prisma is mocked; no database
or env files are used):

```bash
rtk proxy python3 -B .claude/scripts/run-heavy.py -- env NODE_OPTIONS=--max-old-space-size=2048 pnpm --filter @bitrate/api exec jest --config test/jest-int.json --runInBand --runTestsByPath src/modules/releases/releases.controller.int-spec.ts
```

After a Nest build or watch compilation, verify the emitted controller in plain Node:

```bash
rtk proxy pnpm --filter @bitrate/api check:release-build
```

This checks runtime imports, DI and Swagger response metadata without loading env
files or connecting to a database. Keep the service's selected Prisma result inferred
and declare the response entity in the Swagger decorators: the compiler plugin can
otherwise emit an absolute TS-source import on a non-ASCII checkout path. Compilation
and ts-jest alone do not detect that startup failure.
