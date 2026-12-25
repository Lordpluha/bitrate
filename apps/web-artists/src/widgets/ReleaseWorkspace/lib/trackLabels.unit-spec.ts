import { echoI18n } from '@entities/release/model/roadmap.fixture'
import { describe, expect, it } from 'vitest'
import {
  audioLabel,
  durationLabel,
  genresLabel,
  isrcLabel,
  type TrackDraft,
} from './trackLabels'

const { t } = echoI18n

const track = (overrides: Partial<TrackDraft> = {}): TrackDraft => ({
  id: '019a0000-0000-7000-8000-000000000601',
  sourceTrackId: null,
  title: 'Night Drive',
  duration: 180,
  isDemo: false,
  isrc: null,
  hasAudio: true,
  genres: [],
  audioFileName: 'night-drive.wav',
  audioSizeBytes: null,
  waveform: [],
  version: 'ORIGINAL',
  status: 'READY',
  ...overrides,
})

const genre = (name: string) => ({
  id: '019a0000-0000-7000-8000-000000000602',
  slug: name.toLowerCase(),
  name,
})

describe('durationLabel', () => {
  it('formats a known duration as minutes and seconds', () => {
    expect(durationLabel(185, t)).toBe('3:05')
  })

  it('formats a zero-length duration rather than calling it unavailable', () => {
    expect(durationLabel(0, t)).toBe('0:00')
  })

  it('reports an unknown duration', () => {
    expect(durationLabel(null, t)).toBe('workspace.track.durationUnavailable')
  })
})

describe('isrcLabel', () => {
  it('shows the formatted code', () => {
    expect(isrcLabel('USRC17607839', t)).toBe(
      'workspace.track.isrc {"code":"US-RC1-76-07839"}',
    )
  })

  it('reports a missing code', () => {
    expect(isrcLabel(null, t)).toBe('workspace.track.noIsrc')
  })
})

describe('audioLabel for reused tracks', () => {
  const sourceTrackId = '019a0000-0000-7000-8000-000000000603'

  it('marks a reused catalogue track with audio', () => {
    expect(audioLabel(track({ sourceTrackId }), t)).toBe('compilation.reused')
  })

  it('marks a reused catalogue track whose audio is gone', () => {
    expect(audioLabel(track({ sourceTrackId, hasAudio: false }), t)).toBe(
      'compilation.unavailable',
    )
  })
})

describe('audioLabel for uploads', () => {
  it('reports a track without audio', () => {
    expect(audioLabel(track({ hasAudio: false }), t)).toBe(
      'workspace.track.noAudio',
    )
  })

  it('names the uploaded file without a size when it is unknown', () => {
    expect(audioLabel(track(), t)).toBe('night-drive.wav')
  })

  it('adds the size of the uploaded file', () => {
    expect(audioLabel(track({ audioSizeBytes: 2048 }), t)).toBe(
      'night-drive.wav · 2.0 KB',
    )
  })

  it('falls back to a generic name when the file name is unknown', () => {
    expect(audioLabel(track({ audioFileName: null }), t)).toBe(
      'workspace.track.audioUploaded',
    )
  })
})

describe('genresLabel', () => {
  it('lists the genre names', () => {
    const genres = [genre('House'), genre('Techno')]

    expect(genresLabel(track({ genres }), t)).toBe('House, Techno')
  })

  it('reminds that a genre is needed', () => {
    expect(genresLabel(track(), t)).toBe('workspace.track.noGenres')
  })
})
