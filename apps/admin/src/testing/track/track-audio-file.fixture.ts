import type { TrackAudioFile } from '@domain/track'

/** One transcoded rendition; the id follows its format and bitrate so lists stay unique. */
export function trackAudioFile(overrides: Partial<TrackAudioFile> = {}): TrackAudioFile {
  return {
    id: `file-${overrides.format ?? 'cmaf'}-${overrides.bitrate ?? 128}`,
    format: 'cmaf',
    bitrate: 128,
    codec: 'mp4a.40.2',
    size: 1024,
    ...overrides,
  }
}
