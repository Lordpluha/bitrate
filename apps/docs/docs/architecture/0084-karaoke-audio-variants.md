# ADR-0084: Karaoke audio as pre-mixed variants, stems from the artist or ML

Status: Proposed

Date: 2026-12-07

## Context

[Karaoke](../specs/karaoke.md) needs a way to lower or remove the lead vocal during playback,
on web-player, desktop (both `<bitrate-player>`) and mobile (`react-native-track-player`).

- `<bitrate-player>` plays one CMAF stream through one MSE `SourceBuffer`
  (`packages/player/src/engine/cmaf/streamLoader.ts`). It has no Web Audio graph.
- Renditions are encrypted with ClearKey `cbcs`
  ([ADR-0077](./0077-cmaf-content-encryption.md)). An unencrypted rendition sits beside
  them.
- The mobile engine has no client-side mixing at all.
- No track has stems. Bitrate runs on a single k3s node with a 99.5% availability target.

The owner decided that the instrumental comes from the artist when they provide one, and
from ML separation otherwise.

## Decision

1. **Variants are mixed on the server.** A track may have `ORIGINAL`, `GUIDE` (instrumental
   + lead vocal at −12 dB) and `INSTRUMENTAL` audio, each packaged as ordinary CMAF
   renditions (`TrackFile.variant`) at 192 kbps, encrypted and unencrypted, under the
   track's one content key. The client switches between variants as it switches between
   files. It never mixes audio.
2. **Stems, in order of preference:** official stems uploaded by the artist; otherwise a
   two-stem separation (`htdemucs`) in `apps/ml`. That is the Python BullMQ worker without
   HTTP planned for [recommendations](../specs/recommendations.md).
3. **Ownership.** `apps/ml` only separates and writes the two stems to object storage. The
   existing audio worker ([ADR-0049](./0049-transcode-worker-process-boundary.md)) mixes,
   encodes, encrypts and publishes the variants and owns `Track.karaoke.status`. Stems are
   kept privately, so a model or mix change can rebuild variants without separating again.
4. **Separation is background work.** A queue `karaoke-separation` with concurrency 1 and the
   lowest priority. It runs only for published tracks with synced lyrics whose artist
   allows it. It never affects a release's status.

## Consequences

- Karaoke works on every client, with DRM and the unencrypted fallback, with no new audio
  engine. Switching costs one stream reopen (target: under 300 ms of silence).
- The vocal control has steps, not a continuous slider. Key and tempo change are out of
  reach without client-side processing.
- Storage per karaoke-ready track grows by about 1.2× its original.
- Bitrate gets its first Python workload and its first heavy CPU job on the shared node. Memory
  limits and the backfill rate must be measured before the backfill runs.
- The Artist Agreement needs a revision covering derivative instrumentals before ML
  versions are made.

## Alternatives considered

- **Client-side mixing of two synced streams (Web Audio `GainNode`s):** a continuous slider,
  but two MSE pipelines to keep in sample sync, unclear Web Audio access to EME-decrypted
  media, and nothing equivalent on `react-native-track-player`.
- **One multichannel stream (vocal and accompaniment as separate channel pairs) split in
  Web Audio:** perfect sync, but multichannel AAC over MSE with EME is not reliably
  supported, it doubles the bytes of every karaoke play, and mobile still cannot use it.
  It is the path to revisit if a continuous slider or key change is wanted later.
- **Separation on the client (WASM or ONNX model):** no server cost, but too slow and heavy
  for phones, and the decoded original would have to leave the DRM path.
- **A hosted separation API:** no load on the node, but sends masters to a third party and
  adds a per-track cost.
