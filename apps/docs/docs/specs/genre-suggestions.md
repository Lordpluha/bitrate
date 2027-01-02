# Design specification: Genre suggestions for recordings

Date: 2026-12-07

Status: Implemented (stage 1, and stage 2 behind a flag)

## Problem

Before submitting, artists have to pick 1–3 genres for each recording from a catalogue of about
80 genres. Nothing helped them choose. The seed data was no better: it gave every imported NCS
track one or two random genres, although NCS publishes the real genre of each song. So genre
browse, charts and recommendations ran on noise in development.

## Goals

- Suggest genres for a recording while the artist prepares a release, in the existing genre
  dialog, without choosing anything for them.
- Use the evidence already available: the genre tag in the uploaded master, the genres of the
  release's other recordings, and the genres the artist uses most.
- Keep the suggestion sources open, so audio analysis can be added later as another source.
- Seed NCS tracks with their real NCS genre.

## Non-goals

- Applying genres automatically, or changing the submission rule (genres stay required).
- Backfilling file tags for masters uploaded before this change.
- Creating catalogue genres from artist uploads. Only the seed creates genres.

## Design

**Reading the tag.** `storeReleaseMaster` already holds the uploaded master on local disk while
it probes the duration, draws the waveform and hashes the file. Alongside those steps it reads
the genre tags with music-metadata (`duration: false`, `skipCovers: true`). It splits
multi-value fields ("Electronic; House") and keeps at most 8 distinct tags of at most 64
characters. The raw tags are stored in `ArtistTrackDraft.embeddedGenres` through
`masterColumns`. Adding or replacing a master therefore refreshes them in the same write. If
the tags cannot be parsed, the list is empty and the upload still succeeds.

**Matching.** `src/common/genres` turns a tag into catalogue slugs. `&` and a standalone
`n`/`'n'` become `and`. A few aliases are mapped (DnB, Hip Hop, RnB, Lo-fi, Electronica…).
The whole tag is tried first, then its shorter word suffixes ("Future House" → `house`,
"Melodic Dubstep" → `dubstep`). Names joined by `and` are never shortened, so Drum & Bass
cannot fall back to Bass. Tags are matched when suggestions are requested, so genres that
admins add later are picked up without reprocessing.

**Endpoint.** `GET /api/v1/artists/me/releases/:id/tracks/:trackId/genre-suggestions`
(ArtistAuth, `private, no-store`) returns `[{ genre: {id, slug, name}, source }]`:

- It returns at most 3 genres (`MAX_RECORDING_GENRES`), never one the recording already has,
  and each genre once, under its strongest source.
- Sources rank `FILE_TAG` (the file's tags), then `RELEASE` (genres of the release's other
  live recordings, most used first), then `ARTIST_HISTORY`.
- `ARTIST_HISTORY` counts the artist's top 5 genres across their drafts on other releases
  plus live catalogue tracks that credit them as primary or featured artist.
- It returns 404 when the recording is not the signed-in artist's, is deleted, or sits on a
  deleted release.

The service only reads data; the data-ownership lint rule applies to writes.

**Workspace.** `TrackGenresDialog` shows a "Suggested" row of chips between the chosen genres
and the search box. Each chip names its reason for screen readers and in a tooltip ("from
the file tags", "used on this release", "one of your usual genres").

- Tapping a chip adds the genre to the selection. Saving still goes through the existing
  PATCH.
- Chips are disabled once three genres are chosen.
- The row is hidden while loading, on a failed read, and when there is nothing to suggest,
  because the suggestions are only a shortcut. Strings are in uk/pl/en.
- The design system gains `Chip/Suggested` in `artist.lib.pen`.

**Seed.** `NcsGenreLinker` links each imported NCS song and its instrumental to the NCS genre.
It looks the genre up by slug or name and creates it if missing (seed only). `CatalogSeeder`
no longer assigns random genres, and artist genres are derived from the real track genres.

## Stage 2: audio analysis

Date: 2027-01-02. Off by default behind `GENRE_DETECTION_ENABLED`.

The transcode worker listens to each new master and stores up to three genres in
`ArtistTrackDraft.detectedGenres`. They become the `AUDIO_ANALYSIS` source, ranked after
`FILE_TAG`, and go through the same catalogue matcher. Still nothing is chosen for the artist.

**Work list.** The recording's row is the queue. `genresDetectedAt` is empty until the worker
claims the master, and attaching another master empties it again. An idle worker looks every 15
seconds, newest first, at draft releases only, so drafts that existed before the switch was
turned on are covered too. There is no BullMQ queue, because
[ADR-0086](../architecture/0086-rabbitmq-replaces-bullmq.md) retires it. A failed master is
logged and not retried: the cost is one suggestion.

**Inference.** A child process decodes three 10-second excerpts (around 20%, 50% and 80% of the
track), computes Kaldi log-mel features and runs the model with the WASM build of ONNX Runtime;
the native build does not support Alpine. A genre counts with its best excerpt. The child
blocks for about 4.5 s per excerpt on one CPU, peaks at 590 MB and returns the memory by
exiting. It gets `PATH` and nothing else from the worker's environment.

**Model.** MIT's [Audio Spectrogram Transformer](https://huggingface.co/MIT/ast-finetuned-audioset-10-10-0.4593)
(Gong, Chung and Glass, BSD-3-Clause), trained on AudioSet, as the 8-bit ONNX export (91 MB).
The image downloads it pinned by revision and checksum. For a local run, download the file named
in `apps/api/Dockerfile` to `apps/api/models/ast-audioset.onnx` and start the worker with the
flag on.

**Measured.** On 40 NCS tracks and 80 GTZAN clips, a hit means that a suggested genre fits the
track's label:

| Sample | First genre fits | One of the first two | One of three |
| --- | --- | --- | --- |
| NCS (electronic) | 11 of 40 | 20 of 40 | 26 of 40 (65%) |
| GTZAN (ten broad genres) | 50 of 80 | 65 of 80 | 70 of 80 (88%) |

The samples are small, and the score threshold was lowered after looking at them, so expect
somewhat less on new music. AudioSet names 36 genres, not Deep House, UK Garage
or Phonk. That is enough for a hint and not for choosing genres automatically.

**Switching it on.** Make sure the node has about 600 MB of free memory, set the `production`
environment variable `GENRE_DETECTION_ENABLED` to `true` and deploy. The worker's memory limit
is 1.5 GiB. To switch it off, remove the variable and deploy; stored genres stay suggested.

## Acceptance criteria

- [x] A master's genre tags are read on upload and replaced on re-upload; unreadable tags do
      not fail the upload (`release-master-tags.unit-spec.ts`, `release-media.service.unit-spec.ts`).
- [x] Tags match catalogue genres by slug, name, alias and suffix; `and` names stay whole;
      unknown tags are ignored (`common/genres/genre-tags.unit-spec.ts`).
- [x] Suggestions are ranked FILE_TAG → RELEASE → ARTIST_HISTORY, at most 3, without chosen
      genres or duplicates; empty without evidence; 404 for foreign or deleted recordings;
      400 for a malformed ID; 401 without a session (`genre-suggestions.int-spec.ts`).
- [x] The dialog shows suggested chips with their reason, adds one on tap, hides chosen ones,
      disables them at three genres and renders nothing when unavailable
      (`TrackGenresDialog.unit-spec.tsx`).
- [x] Seeded NCS tracks carry their NCS genre instead of a random one (seeders; checked by
      type check and lint, not by a live seed run).
- [x] `packages/contracts/src/api/v1.ts` matches the generated contract in CI.
- [x] The worker stores what it heard for the current master only, tries a master once, and does
      nothing while the flag is off (`genre-detection.service.unit-spec.ts`,
      `genre-detection.poller.unit-spec.ts`).
- [x] The features match the reference extractor (`audio-features.unit-spec.ts`), and the image
      build runs ffmpeg, the runtime and the model together (`apps/api/Dockerfile`).
- [ ] The release-draft "Track genres" screens show the Suggested row (the library component
      exists; the screens are updated once the document reloads its import).

## Risks

- Tags are often missing or wrong (for example, "Other"). Mitigation: suggestions are never
  applied, and an unknown tag matches nothing.
- The suffix fallback can be too broad, e.g. "Electro House" → House. That is acceptable for
  a hint; exact matches always win.
- Masters uploaded before this change have no stored tags, so their suggestions come from the
  release and history only.

## Alternatives considered

- Storing matched genre IDs instead of raw tags. Rejected: they go stale when admins edit the
  catalogue, and storing them needs a new table for no gain.
- Choosing suggested genres automatically. Rejected in chat (2026-12-07): the artist picks;
  suggestions are chips.
- Audio analysis only. Rejected: a tag the artist wrote is stronger evidence than a guess.
- Essentia's Discogs-EffNet models (400 styles). Rejected: the weights are licensed
  CC BY-NC-SA 4.0, which excludes commercial use without a separate licence.
- CLAP (Apache-2.0), which can score any genre name. Rejected after the same measurement: the
  better of two checkpoints had a fitting genre in its top three for 11 of 40 NCS tracks.
- A separate Python service. Not needed: the model runs in the worker that already exists.
