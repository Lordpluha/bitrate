import type { NotificationsProducer as NotificationClient } from '@bitrate/notification-client'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { PUBLIC_ALBUM_WHERE } from '@modules/albums/orm'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import { type PrismaMock, prismaMock, resetPrismaMock, untypedSpy } from '@test/mocks'
import type { Queue } from 'bullmq'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { NotificationEventsSender } from './notification-events.sender'
import { NotificationQueueSender } from './notification-queue.sender'

const ANA = '0193f6a0-0000-7000-8000-00000000000a'
const BOB = '0193f6a0-0000-7000-8000-00000000000b'
const ALBUM = '0193f6a0-0000-7000-8000-00000000000c'
const TRACK = '0193f6a0-0000-7000-8000-00000000000d'
const REQUEST = '0193f6a0-0000-7000-8000-00000000000e'
const ACTIVE = { deletedAt: null }
const PUBLISHED_AT = new Date('2026-12-26T12:00:00.000Z')
const ana = { id: ANA, username: 'ana' }
const bob = { id: BOB, username: 'bob' }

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
    expect(untypedSpy(prisma.userFollow.findUnique)).toHaveBeenCalledWith({
      where: { followerId_followingId: { followerId: ANA, followingId: BOB } },
      select: {
        follower: { select: { id: true, username: true, deletedAt: true } },
        following: { select: { deletedAt: true } },
      },
    })
  })

  it.each([
    ['undone', null],
    [
      'by a deleted account',
      { follower: { ...ana, deletedAt: new Date() }, following: { deletedAt: null } },
    ],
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

  it('sends a friend request while both accounts are active', async () => {
    prisma.friendRequest.findFirst.mockResolvedValue({ receiverId: BOB, sender: ana } as never)
    await sender.send('friend-request', { requestId: REQUEST })

    expect(client.friendRequested).toHaveBeenCalledWith({
      requestId: REQUEST,
      receiverId: BOB,
      sender: ana,
    })
    expect(untypedSpy(prisma.friendRequest.findFirst)).toHaveBeenCalledWith({
      where: { id: REQUEST, sender: ACTIVE, receiver: ACTIVE },
      select: { receiverId: true, sender: { select: { id: true, username: true } } },
    })
  })

  it.each([
    ['smaller', ana, BOB],
    ['larger', bob, ANA],
  ])(
    'names the accepter of a friend request who has the %s id',
    async (_case, accepter, requesterId) => {
      prisma.friendship.findFirst.mockResolvedValue({ userA: ana, userB: bob } as never)
      await sender.send('friend-accepted', { accepterId: accepter.id, requesterId })

      expect(client.friendAccepted).toHaveBeenCalledWith({ accepter, requesterId })
      expect(untypedSpy(prisma.friendship.findFirst)).toHaveBeenCalledWith({
        where: { userAId: ANA, userBId: BOB, userA: ACTIVE, userB: ACTIVE },
        select: {
          userA: { select: { id: true, username: true } },
          userB: { select: { id: true, username: true } },
        },
      })
    },
  )

  it('sends a public track to the active followers of its artist', async () => {
    prisma.track.findFirst.mockResolvedValue({ id: TRACK, title: 'Dawn', artist: bob } as never)
    prisma.userFollowedArtist.findMany.mockResolvedValue([{ userId: ANA }] as never)
    await sender.send('new-release', { trackId: TRACK })

    expect(client.trackPublished).toHaveBeenCalledWith({
      artist: bob,
      track: { id: TRACK, title: 'Dawn' },
      followerIds: [ANA],
    })
    expect(untypedSpy(prisma.track.findFirst)).toHaveBeenCalledWith({
      where: { id: TRACK, ...PUBLIC_TRACK_WHERE, artist: ACTIVE },
      select: { id: true, title: true, artist: { select: { id: true, username: true } } },
    })
    expect(untypedSpy(prisma.userFollowedArtist.findMany)).toHaveBeenCalledWith({
      where: { artistId: BOB, user: ACTIVE },
      select: { userId: true },
    })
  })

  describe('a release', () => {
    const album = {
      id: ALBUM,
      title: 'Night',
      publishedAt: PUBLISHED_AT,
      artist: bob,
      tracks: [{ track: { id: TRACK, title: 'Dawn' } }],
    }
    const event = {
      artist: bob,
      album: { id: ALBUM, title: 'Night' },
      firstTrack: { id: TRACK, title: 'Dawn' },
      followerIds: [ANA],
    }

    beforeEach(() => {
      prisma.album.findFirst.mockResolvedValue(album as never)
      prisma.userFollowedArtist.findMany.mockResolvedValue([{ userId: ANA }] as never)
    })

    it('goes to the followers of its artist with its first public track', async () => {
      await sender.send('release-published', { albumId: ALBUM })

      expect(client.releasePublished).toHaveBeenCalledWith(event)
      expect(untypedSpy(prisma.album.findFirst)).toHaveBeenCalledWith({
        where: { id: ALBUM, ...PUBLIC_ALBUM_WHERE, artist: ACTIVE },
        select: {
          id: true,
          title: true,
          publishedAt: true,
          artist: { select: { id: true, username: true } },
          tracks: {
            where: { track: PUBLIC_TRACK_WHERE },
            orderBy: [{ discNumber: 'asc' }, { trackNumber: 'asc' }],
            take: 1,
            select: { track: { select: { id: true, title: true } } },
          },
        },
      })
    })

    it('carries the message its artist had approved', async () => {
      prisma.promotionPlan.findFirst.mockResolvedValue({
        steps: [{ body: 'Thank you!', aiGenerated: true }],
      } as never)
      await sender.send('release-published', { albumId: ALBUM })

      expect(client.releasePublished).toHaveBeenCalledWith({
        ...event,
        followerMessage: { text: 'Thank you!', aiGenerated: true },
      })
    })

    it.each([
      ['is not public', null],
      ['has no date', { ...album, publishedAt: null }],
      ['has no public track', { ...album, tracks: [] }],
    ])('is not sent when it %s', async (_case, found) => {
      prisma.album.findFirst.mockResolvedValue(found as never)
      await sender.send('release-published', { albumId: ALBUM })

      expect(client.releasePublished).not.toHaveBeenCalled()
    })
  })

  it('sends nothing about a request, friendship or track that is gone', async () => {
    await sender.send('friend-request', { requestId: REQUEST })
    await sender.send('friend-accepted', { accepterId: ANA, requesterId: BOB })
    await sender.send('new-release', { trackId: TRACK })

    expect(client.friendRequested).not.toHaveBeenCalled()
    expect(client.friendAccepted).not.toHaveBeenCalled()
    expect(client.trackPublished).not.toHaveBeenCalled()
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
