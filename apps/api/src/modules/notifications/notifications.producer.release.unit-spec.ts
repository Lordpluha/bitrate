import { describe, expect, it, jest } from '@jest/globals'
import type { Queue } from 'bullmq'
import { NotificationsProducer } from './notifications.producer'
import { NOTIFICATION_JOB_OPTIONS, NOTIFICATION_JOBS } from './notifications.queue'

const makeQueue = () => ({ add: jest.fn(async () => ({})) }) as unknown as jest.Mocked<Queue>

describe('NotificationsProducer accepted and release jobs', () => {
  it('enqueues a friend acceptance with retries', async () => {
    const queue = makeQueue()
    const payload = { accepterId: 'a', requesterId: 'b' }

    await new NotificationsProducer(queue).friendAccepted(payload)

    expect(queue.add).toHaveBeenCalledWith(
      NOTIFICATION_JOBS.FRIEND_ACCEPTED,
      payload,
      NOTIFICATION_JOB_OPTIONS,
    )
  })

  it('enqueues one release-published job per album with retries', async () => {
    const queue = makeQueue()

    await new NotificationsProducer(queue).releasePublished({ albumId: 'al1' })

    expect(queue.add).toHaveBeenCalledWith(
      NOTIFICATION_JOBS.RELEASE_PUBLISHED,
      { albumId: 'al1' },
      { ...NOTIFICATION_JOB_OPTIONS, jobId: 'release-published-al1' },
    )
  })
})
