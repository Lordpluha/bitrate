import { describe, expect, it } from '@jest/globals'
import {
  parseReleasePublishJob,
  parseReleaseTrackSettledJob,
  RELEASE_PUBLISHING_JOB_OPTIONS,
} from './release-publishing.queue'

const ID = '0f8b2c3e-6a1d-4b7e-9c2f-1a2b3c4d5e6f'

describe('parseReleasePublishJob', () => {
  it('accepts a release id', () => {
    const result = parseReleasePublishJob({ releaseId: ID })

    expect(result.success).toBe(true)
    expect(result.data).toEqual({ releaseId: ID })
  })

  it.each([[{ releaseId: 'not-a-uuid' }], [{}], [null]])('rejects %p', (data) => {
    expect(parseReleasePublishJob(data).success).toBe(false)
  })
})

describe('parseReleaseTrackSettledJob', () => {
  it('accepts a track id', () => {
    const result = parseReleaseTrackSettledJob({ trackId: ID })

    expect(result.success).toBe(true)
    expect(result.data).toEqual({ trackId: ID })
  })

  it.each([[{ trackId: 'not-a-uuid' }], [{ releaseId: ID }], [null]])('rejects %p', (data) => {
    expect(parseReleaseTrackSettledJob(data).success).toBe(false)
  })
})

describe('RELEASE_PUBLISHING_JOB_OPTIONS', () => {
  it('retries with exponential backoff and bounds retained jobs', () => {
    expect(RELEASE_PUBLISHING_JOB_OPTIONS).toEqual({
      attempts: 5,
      backoff: { type: 'exponential', delay: 10_000 },
      removeOnComplete: { age: 86_400, count: 1_000 },
      removeOnFail: { age: 604_800, count: 1_000 },
    })
  })
})
