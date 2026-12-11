import { describe, expect, it, jest } from '@jest/globals'
import type { Notification } from '@prisma/client'
import { type Job, UnrecoverableError } from 'bullmq'
import type { NotificationLivePublisher } from './live/notification-live.publisher'
import { NotificationsConsumer } from './notifications.consumer'
import { NOTIFICATION_JOBS } from './notifications.queue'
import type { NotificationsService } from './notifications.service'

const ids = { a: '0199d0c1-6c2a-7b3e-9a4f-1c2d3e4f5a6b', b: '0199d0c1-6c2a-7b3e-9a4f-1c2d3e4f5a6c' }
const makeService = () =>
  ({
    notifyFollow: jest.fn(async () => []),
    notifyNewRelease: jest.fn(async () => []),
    notifyFriendRequest: jest.fn(async () => []),
    notifyFriendAccepted: jest.fn(async () => []),
  }) as unknown as jest.Mocked<NotificationsService>

const makeLive = () =>
  ({ created: jest.fn(async () => undefined) }) as unknown as jest.Mocked<NotificationLivePublisher>

describe('NotificationsConsumer', () => {
  it("pushes the rows a job created to the listeners' open streams", async () => {
    const service = makeService()
    const live = makeLive()
    const row = { id: 'n1', userId: ids.b } as Notification
    service.notifyFollow.mockResolvedValueOnce([row] as never)

    await new NotificationsConsumer(service, live).process({
      name: NOTIFICATION_JOBS.FOLLOW,
      data: { followerId: ids.a, followingId: ids.b },
    } as Job)

    expect(live.created).toHaveBeenCalledWith([row])
  })

  it('writes a follow notification for a follow job', async () => {
    const service = makeService()
    await new NotificationsConsumer(service, makeLive()).process({
      name: NOTIFICATION_JOBS.FOLLOW,
      data: { followerId: ids.a, followingId: ids.b },
    } as Job)

    expect(service.notifyFollow).toHaveBeenCalledWith({ followerId: ids.a, followingId: ids.b })
  })

  it('fans a release out for a new-release job', async () => {
    const service = makeService()
    await new NotificationsConsumer(service, makeLive()).process({
      name: NOTIFICATION_JOBS.NEW_RELEASE,
      data: { trackId: ids.a },
    } as Job)

    expect(service.notifyNewRelease).toHaveBeenCalledWith({ trackId: ids.a })
  })

  it('routes friend request and acceptance jobs', async () => {
    const service = makeService()
    const consumer = new NotificationsConsumer(service, makeLive())
    await consumer.process({
      name: NOTIFICATION_JOBS.FRIEND_REQUEST,
      data: { requestId: ids.a },
    } as Job)
    await consumer.process({
      name: NOTIFICATION_JOBS.FRIEND_ACCEPTED,
      data: { accepterId: ids.b, requesterId: ids.a },
    } as Job)

    expect(service.notifyFriendRequest).toHaveBeenCalledWith({ requestId: ids.a })
    expect(service.notifyFriendAccepted).toHaveBeenCalledWith({
      accepterId: ids.b,
      requesterId: ids.a,
    })
  })

  it('stops retrying a malformed payload', async () => {
    const service = makeService()
    await expect(
      new NotificationsConsumer(service, makeLive()).process({
        name: NOTIFICATION_JOBS.FOLLOW,
        data: { followerId: 'x' },
      } as Job),
    ).rejects.toBeInstanceOf(UnrecoverableError)
    expect(service.notifyFollow).not.toHaveBeenCalled()
  })
})
