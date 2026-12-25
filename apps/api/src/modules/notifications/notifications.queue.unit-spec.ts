import { describe, expect, it } from '@jest/globals'
import { NOTIFICATION_JOB_OPTIONS, parseReleasePublishedJob } from './notifications.queue'

const ALBUM_ID = '0199d0c1-6c2a-7b3e-9a4f-1c2d3e4f5a71'

describe('notifications queue contract', () => {
  it('accepts a release-published payload with an album uuid', () => {
    const parsed = parseReleasePublishedJob({ albumId: ALBUM_ID })

    expect(parsed.success).toBe(true)
    expect(parsed.data).toEqual({ albumId: ALBUM_ID })
  })

  it('rejects a release-published payload without a valid album uuid', () => {
    expect(parseReleasePublishedJob({}).success).toBe(false)
    expect(parseReleasePublishedJob({ albumId: 'not-a-uuid' }).success).toBe(false)
  })

  it('retries with exponential backoff and bounded job retention', () => {
    expect(NOTIFICATION_JOB_OPTIONS).toEqual({
      attempts: 5,
      backoff: { type: 'exponential', delay: 2_000 },
      removeOnComplete: { age: 86_400, count: 1_000 },
      removeOnFail: { age: 604_800, count: 1_000 },
    })
  })
})
