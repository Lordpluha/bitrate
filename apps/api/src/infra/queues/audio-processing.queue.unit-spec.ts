import { describe, expect, it } from '@jest/globals'
import { AUDIO_PROCESSING_JOB_OPTIONS, parseConvertAudioJob } from './audio-processing.queue'

const valid = {
  trackId: 'track-1',
  artistId: 'artist-1',
  sourceFileName: 'source.mp3',
  masterKey: 'masters/source.mp3',
  bitrates: ['128k', '192k'],
}

describe('parseConvertAudioJob', () => {
  it('accepts a key-based payload, with optional trigger and input probe', () => {
    const result = parseConvertAudioJob({
      ...valid,
      trigger: 'REPROCESS',
      input: { bytes: 10, codec: null, container: 'mpeg', bitrateKbps: 128, durationSec: 3 },
    })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.masterKey).toBe('masters/source.mp3')
  })

  it('accepts a keep-published re-encryption with a hex generation salt (#744)', () => {
    const result = parseConvertAudioJob({
      ...valid,
      trigger: 'REPROCESS',
      keepPublished: true,
      generation: 'a1b2c3d4e5f60718',
    })

    expect(result).toMatchObject({
      success: true,
      data: { keepPublished: true, generation: 'a1b2c3d4e5f60718' },
    })
    expect(parseConvertAudioJob({ ...valid, generation: '../escape' }).success).toBe(false)
  })

  it('rejects the legacy path-based payload with a reason', () => {
    const { masterKey: _omitted, ...rest } = valid
    const result = parseConvertAudioJob({
      ...rest,
      inputPath: '/storage/source.mp3',
      outputDir: '/storage',
    })

    expect(result.success).toBe(false)
    if (!result.success) expect(result.reason).toContain('masterKey')
  })

  it.each([
    ['an absolute key', { masterKey: '/etc/passwd' }],
    ['a traversing key', { masterKey: 'masters/../../x' }],
    ['an empty bitrate list', { bitrates: [] }],
    ['a malformed bitrate', { bitrates: ['fast'] }],
    ['a bitrate with a prefix', { bitrates: ['x128k'] }],
    ['a bitrate with a suffix', { bitrates: ['128kbps'] }],
    ['an input probe of the wrong shape', { input: { bytes: 'many' } }],
    ['a missing track id', { trackId: '' }],
  ])('rejects %s', (_name, override) => {
    expect(parseConvertAudioJob({ ...valid, ...override }).success).toBe(false)
  })

  it('rejects non-object data', () => {
    expect(parseConvertAudioJob(null).success).toBe(false)
    expect(parseConvertAudioJob('x').success).toBe(false)
  })
})

describe('parseConvertAudioJob details', () => {
  it('keeps every field of the input probe', () => {
    const input = { bytes: 10, codec: 'mp3', container: null, bitrateKbps: 320, durationSec: null }
    const result = parseConvertAudioJob({ ...valid, input })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.input).toEqual(input)
  })

  it('explains why a key is not a relative object key', () => {
    const result = parseConvertAudioJob({ ...valid, masterKey: 'masters\\source.mp3' })

    expect(result.success).toBe(false)
    if (!result.success) expect(result.reason).toBe('masterKey: must be a relative object key')
  })
})

describe('AUDIO_PROCESSING_JOB_OPTIONS', () => {
  it('retries with exponential backoff and bounds retained jobs', () => {
    expect(AUDIO_PROCESSING_JOB_OPTIONS).toEqual({
      attempts: 5,
      backoff: { type: 'exponential', delay: 5_000 },
      removeOnComplete: { age: 3_600, count: 1_000 },
      removeOnFail: { age: 604_800, count: 5_000 },
    })
  })
})
