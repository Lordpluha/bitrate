import type { TrackDetail } from '@domain/track'
import { track } from './track.fixture'
import { trackAudioFile } from './track-audio-file.fixture'

/** The detail of `track()`: one rendition, no credits, genres, albums or open reports. */
export function trackDetail(overrides: Partial<TrackDetail> = {}): TrackDetail {
  return {
    ...track(),
    artistId: '9b2e1c4a-7d6f-4e3a-8c21-5f0a1b2c3d4e',
    audioFiles: [trackAudioFile()],
    artists: [],
    genres: [],
    albums: [],
    openReportCount: 0,
    ...overrides,
  }
}
