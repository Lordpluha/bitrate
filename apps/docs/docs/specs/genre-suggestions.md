# Design specification: Genre suggestions for recordings

Date: 2026-12-07

Status: Implemented (stage 1); audio analysis is stage 2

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
- Audio-content analysis in this stage (see Stage 2).
- Backfilling suggestions for masters uploaded before this change.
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

A separate worker analyses the stored master and adds an `AUDIO_ANALYSIS` source, ranked
after `FILE_TAG`. A candidate is a Python worker running Essentia with a Discogs-EffNet style
model, triggered over BullMQ after the master is stored. It would map the model's styles onto
catalogue slugs with the same matcher. That means a new service in k3s, about 1–2 GiB of RAM
and a model download. It ships as its own PR with its own capacity review. The endpoint shape
and the chips stay the same; only a source value is added.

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
- [ ] `packages/contracts/src/api/v1.ts` matches the generated contract in CI (it was spliced
      from a document built by the releases test app, because generating it needs a running
      API).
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
- Audio analysis only. Deferred to stage 2 because of its cost on a single-node cluster.
