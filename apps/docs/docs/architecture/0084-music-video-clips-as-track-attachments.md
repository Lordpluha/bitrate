# ADR-0084: Music video clips are attachments of a track, not a video product

Status: Proposed

Date: 2026-12-07

Spec: [track-clips](../specs/track-clips.md).

## Context

Artists publish their music with videos: an official clip, a lyric video, a live take. Today they
can only link a YouTube channel in their profile socials; Bitrate cannot show a clip next to the
track it belongs to. [ADR-0066](./0066-music-only-product-boundary.md) left music videos
undecided and requires a superseding record for "video-podcasts or similar content";
[the vision](../strategy/vision.md) says "No video until the music case works", and the roadmap
keeps "Music videos" under Future (2027+).

Video is also expensive on the current infrastructure. Audio is served as encrypted CMAF through
the API with per-play sessions and no CDN (ADR-0065, ADR-0067, ADR-0077, ADR-0079), and
production runs on a single k3s node (ADR-0081).

## Decision

- **A clip is an attachment of a recording, never standalone content.** A recording has up to five
  ordered clips, each with a kind (`OFFICIAL`, `LYRIC`, `LIVE`, `VISUALIZER`, `BEHIND_THE_SCENES`,
  `OTHER`). The first clip is the primary one. There is no video catalogue, feed, search
  vertical or recommendation surface for clips; a clip is reached from its track, album or
  artist. This keeps Bitrate music-only in the sense of ADR-0066.
- **Two sources: a YouTube link or an uploaded file.** YouTube is the only external provider. Links
  are validated by URL pattern and YouTube oEmbed and played through the privacy-enhanced embed
  (`youtube-nocookie.com`) behind a click-to-load facade. Other providers need a change to this
  record.
- **Uploaded clips follow the audio delivery model.** The master is uploaded with presigned
  multipart straight to object storage (4 GB, 15 minutes, mp4/mov/webm). A dedicated
  `video-processing` BullMQ queue in the worker encodes H.264 + AAC CMAF at 480p and 720p. The
  renditions are encrypted with a per-clip content key (ADR-0077), and one unencrypted 720p
  rendition is kept for WebKit until FairPlay. Bytes are served through the API under a clip play
  session (ADR-0067) with its own byte budget and pacing; there is still no CDN.
- **A clip is watched, not played along.** Opening a clip pauses the audio player; the clip
  plays with its own sound. Clip views are a separate metric: they never change `playCount`,
  listening history or recommendation signals.
- **A separate `<bitrate-video>` custom element** in `@bitrate/player` plays uploaded clips on web
  and desktop. It reuses the CMAF engine (MSE, ABR, ClearKey, fragment index). The audio
  `<bitrate-player>` contract (ADR-0063, ADR-0064) does not change. Mobile plays clips with
  `expo-video`.
- **Clips are reviewed content.** Draft clips are reviewed with the release. After publication,
  adding, replacing or reordering a clip is a reviewed change (`RECORDING_CLIPS`, ADR-0071).
  Removing a clip is immediate. Operators can report and take down a single clip.

## Consequences

- The vision line "No video until the music case works" and the roadmap entry are amended: music
  videos attached to tracks are in scope; a video product is not.
- Video multiplies traffic through the API (720p is roughly 2.5 Mbps against 320 kbps audio). The
  ladder stops at 720p until a CDN decision replaces ADR-0079 for clips; 1080p needs that record.
- Transcoding a 15-minute master is CPU-heavy on one node. The video queue runs with concurrency 1
  and must not starve `audio-processing`.
- The iOS app must stay outside Apple's Video Partner Program to keep the EEA Music Streaming
  Services Entitlement ([law roadmap](../strategy/law-roadmap.md)). In-app music clips are not
  expected to conflict with it, but this is unverified: confirm it before App Store submission.
  Until then, a build flag can turn clips off on iOS.
- YouTube views are not measurable from an iframe; for YouTube clips only opens are counted.
- An embedded third-party player needs `frame-src` CSP entries and a consent-friendly facade.

## Alternatives considered

- **Keep video out until 2027** — the vision default; rejected because artists already publish
  with clips and the attachment model does not turn Bitrate into a video product.
- **External links only** — cheapest, but leaves artists without a place for clips they do not
  want on YouTube.
- **MP4 through a CDN without encryption** — far cheaper in traffic, but uploaded clips would be
  freely downloadable, unlike audio; rejected for consistency with ADR-0077.
- **A video mode inside `<bitrate-player>`** — one element, but the audio contract and the
  current/prefetch slots would grow video concerns they do not need.
- **Clip muted in place of the cover, synced to audio** — impossible for YouTube and for clips
  whose length differs from the recording.
