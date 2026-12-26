import type { NotificationsProducer as NotificationClient } from '@bitrate/notification-client'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Queue } from 'bullmq'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { NotificationEventsSender } from './notification-events.sender'
import { NotificationQueueSender } from './notification-queue.sender'

const ANA = '0193f6a0-0000-7000-8000-00000000000a'
const BOB = '0193f6a0-0000-7000-8000-00000000000b'
const ALBUM = '0193f6a0-0000-7000-8000-00000000000c'

describe('NotificationQueueSender', () => {
  it('queues one job per event, however often it is sent', async () => {
    const queue = mockDeep<Queue>()
    await new NotificationQueueSender(queue).send('follow', { followerId: ANA }, 'event-1')

    expect(queue.add).toHaveBeenCalledWith(
      'follow',
      { followerId: ANA },
      expect.objectContaining({ jobId: 'event-1', attempts: 5 }),
    )
  })

  it('queues nothing for a purged account: the rows went by cascade', async () => {
    const queue = mockDeep<Queue>()
    await new NotificationQueueSender(queue).send('user-purged', { userId: ANA }, 'event-1')

    expect(queue.add).not.toHaveBeenCalled()
  })
})

describe('NotificationEventsSender', () => {
  let prisma: PrismaMock
  let client: DeepMockProxy<NotificationClient>
  let sender: NotificationEventsSender

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    client = mockDeep<NotificationClient>()
    sender = new NotificationEventsSender(prisma, client)
  })

  it('adds the follower name to a follow', async () => {
    prisma.userFollow.findUnique.mockResolvedValue({
      follower: { id: ANA, username: 'ana', deletedAt: null },
      following: { deletedAt: null },
    } as never)
    await sender.send('follow', { followerId: ANA, followingId: BOB })

    expect(client.followed).toHaveBeenCalledWith({
      follower: { id: ANA, username: 'ana' },
      followingId: BOB,
    })
  })

  it.each([
    ['undone', null],
    [
      'to a deleted account',
      {
        follower: { id: ANA, username: 'ana', deletedAt: null },
        following: { deletedAt: new Date() },
      },
    ],
  ])('sends nothing for a follow %s', async (_case, follow) => {
    prisma.userFollow.findUnique.mockResolvedValue(follow as never)
    await sender.send('follow', { followerId: ANA, followingId: BOB })

    expect(client.followed).not.toHaveBeenCalled()
  })

  it('sends a release to the followers of its artist', async () => {
    prisma.album.findFirst.mockResolvedValue({
      id: ALBUM,
      title: 'Night',
      publishedAt: new Date(),
      artist: { id: BOB, username: 'bob' },
      tracks: [{ track: { id: ANA, title: 'Dawn' } }],
    } as never)
    prisma.userFollowedArtist.findMany.mockResolvedValue([{ userId: ANA }] as never)
    await sender.send('release-published', { albumId: ALBUM })

    expect(client.releasePublished).toHaveBeenCalledWith({
      artist: { id: BOB, username: 'bob' },
      album: { id: ALBUM, title: 'Night' },
      firstTrack: { id: ANA, title: 'Dawn' },
      followerIds: [ANA],
    })
  })

  it('passes a purged account on', async () => {
    await sender.send('user-purged', { userId: ANA })

    expect(client.userPurged).toHaveBeenCalledWith({ userId: ANA })
  })

  it('refuses a malformed or unknown event, so it stays in the outbox', async () => {
    await expect(sender.send('follow', { followerId: 'x' })).rejects.toThrow()
    await expect(sender.send('nope', {})).rejects.toThrow('Unknown notification event nope')
  })
})
