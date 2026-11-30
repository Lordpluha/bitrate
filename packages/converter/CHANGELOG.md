# @bitrate/converter

## 3.1.0

### Minor Changes

- 0e9e756: Added `encryptCmafRenditions`, which encrypted CMAF renditions with CENC `cbcs` through Shaka
  Packager (raw key, no clear lead, W3C Common PSSH) and rebuilt their byte index, optionally
  packaging clear copies on the same fragment grid. `packagerPath` resolved the packager binary.

## 3.0.0

### Major Changes

- 800f70a: CMAF renditions now default to 469-frame fragments (10.005 s at 48 kHz) instead of 192 frames
  (4.096 s), per ADR-0065. Removed `convertAudio` (Ogg Opus), `convertAudioToHls`, the `./audio`
  and `./hls` subpath exports and the CLI's `audio` command; nothing streams those formats any more.

## 2.1.1

### Patch Changes

- e97e6c7: A code-health pass fixed bugs found in review and removed duplicated and wasteful work across
  the stack. The API created OAuth accounts atomically, deleted replaced avatars, closed storage
  streams on failure, kept muted notification categories from crowding out releases, reported
  playlist position races as conflicts and re-checked websocket sessions on a timer instead of on
  every message, with narrower reads and shared admin take-down, OAuth and ranking helpers. The
  landing page gave every scene its own particle layout again and stopped per-frame style reads;
  the player stopped rewriting the store on every progress tick and mutation errors were toasted
  once. The admin panel told load failures apart from missing records and kept the page when
  navigating search history; the artist dashboard themed its verify-email page and refreshed only
  the caches a release write changed. The carousel released its re-init listener and honoured
  consumer gaps, the player engine ignored superseded play requests, and the MP4 indexer and SVG
  colour detection did less work per file.

## 2.1.0

### Minor Changes

- 43c90ca: Added a durable per-attempt processing log for the audio pipeline
  (`TrackProcessingAttempt`, one row per BullMQ attempt — successes compact, failures carrying
  the redacted step/error detail) and the operator endpoint that reads it:
  `GET /admin/tracks/:id/processing-attempts` (`tracks:read`, newest first, paginated,
  404 for an unknown id, reachable for a soft-deleted track). `@bitrate/converter`'s FFmpeg
  calls now run through a bounded stderr ring buffer and throw a typed `FfmpegError` carrying
  `exitCode`/`signal`/`timedOut`/`stderrTail`, which the API classifies and redacts before
  persisting. The operator panel's track detail page (`/catalog/:id`) now has a "Processing
  history" section reading that endpoint — a table of attempts with their trigger, outcome
  badge, failed step, duration, error code/message, `willRetry`/`retryable` wording, and worker
  host, with a keyboard-operable diagnostics disclosure (command line, stderr tail, stack, and
  a clipboard "Copy diagnostics" action) on any attempt that has detail to show. A track stuck
  processing or with a failed row on the catalog list, and its own detail page, now link to
  this section directly. The failed/stuck take-down and restore conflict messages on the track
  detail page now say "taken down" instead of the account-oriented "deactivated" wording they
  borrowed from the users/artists screens.

### Patch Changes

- 260eafb: Patched `nodemailer` (quadratic-time DoS in its address parser, GHSA-2x7j-588g-ccc2) and `sharp`
  (bundled a vulnerable libheif, GHSA-rgj7-g3m4-5g8c) to their fixed versions. Both already
  satisfied the existing `^` range in `package.json`, so only the resolved lockfile version moved.

## 2.0.0

### Major Changes

- adc2b7c: Every workspace package moved from the `@spotify/` namespace to `@bitrate/`, the first step of
  the rebranding described in `apps/docs/docs/brand/`. Imports, `--filter` targets in `Taskfile.yml`,
  `lefthook.yml`, and the CI workflows, and the agent-layer rules under `.claude/` were updated to
  match. Documentation that narrates the removed `@spotify/tokens` and `@spotify/tokens-generator`
  packages kept the original names, because those packages never existed under the new namespace.

### Minor Changes

- abe3615: `gen:api` now formats what it writes. `astToString` emits the TypeScript
  printer's own style — semicolons and a four-space indent — while the committed
  `src/api/v1.ts` is Biome-formatted, so regenerating always reported the whole
  file as changed and the CI reproducibility check could never pass on any branch.
  The generator runs Biome over its output, making the command idempotent, and
  `openapi-typescript` is now declared as a dependency of the package that imports
  it rather than being borrowed from another workspace via hoisting.

  The converter also exposes its CMAF and MP4 index helpers as package exports,
  and its test suite runs in CI alongside the API that consumes it.

## 1.1.0

### Minor Changes

- eedc147: Add adaptive HLS audio variants, resilient hls.js playback, and an atomic BullMQ conversion pipeline with versioned jobs, retries, FFmpeg timeouts, stale-job protection, cleanup, and processing statuses.
