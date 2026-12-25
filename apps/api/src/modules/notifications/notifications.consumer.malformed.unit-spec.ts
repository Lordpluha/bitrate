import { describe, expect, it, jest } from '@jest/globals'
import { type Job, UnrecoverableError } from 'bullmq'
import { NotificationsConsumer } from './notifications.consumer'
import { NOTIFICATION_JOBS } from './notifications.queue'
import type { NotificationsService } from './notifications.service'

const ALBUM_ID = '0199d0c1-6c2a-7b3e-9a4f-1c2d3e4f5a70'

const makeService = () =>
  ({
    notifyFollow: jest.fn(async () => undefined),
    notifyNewRelease: jest.fn(async () => undefined),
    notifyReleasePublished: jest.fn(async () => undefined),
    notifyFriendRequest: jest.fn(async () => undefined),
    notifyFriendAccepted: jest.fn(async () => undefined),
  }) as unknown as jest.Mocked<NotificationsService>

const job = (name: string, data: unknown) => ({ id: 'job-1', name, data }) as Job

describe('NotificationsConsumer release and malformed jobs', () => {
  it('notifies followers for a release-published job', async () => {
    const service = makeService()

    await expect(
      new NotificationsConsumer(service).process(
        job(NOTIFICATION_JOBS.RELEASE_PUBLISHED, { albumId: ALBUM_ID }),
      ),
    ).resolves.toBeUndefined()

    expect(service.notifyReleasePublished).toHaveBeenCalledWith({ albumId: ALBUM_ID })
    expect(service.notifyNewRelease).not.toHaveBeenCalled()
  })

  it.each([
    [NOTIFICATION_JOBS.NEW_RELEASE, 'notifyNewRelease', { trackId: 'nope' }],
    [NOTIFICATION_JOBS.RELEASE_PUBLISHED, 'notifyReleasePublished', { albumId: 'nope' }],
    [NOTIFICATION_JOBS.FRIEND_REQUEST, 'notifyFriendRequest', {}],
    [NOTIFICATION_JOBS.FRIEND_ACCEPTED, 'notifyFriendAccepted', { accepterId: ALBUM_ID }],
  ] as const)('drops a malformed %s job without notifying', async (name, method, data) => {
    const service = makeService()

    await expect(
      new NotificationsConsumer(service).process(job(name, data)),
    ).rejects.toBeInstanceOf(UnrecoverableError)

    expect(service[method]).not.toHaveBeenCalled()
  })

  it('ignores an unknown job without notifying anyone', async () => {
    const service = makeService()

    await expect(
      new NotificationsConsumer(service).process(job('unknown-job', { albumId: ALBUM_ID })),
    ).resolves.toBeUndefined()

    for (const fn of Object.values(service)) expect(fn).not.toHaveBeenCalled()
  })
})
