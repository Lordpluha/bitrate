import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { NotificationsProducer } from '@modules/notifications'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { FriendsService } from './friends.service'
import { FRIEND_SELECT } from './orm'

const ME = 'm0000000-0000-7000-8000-000000000000'
const NOW = new Date('2026-10-19T12:00:00.000Z')
const ago = (ms: number) => new Date(NOW.getTime() - ms)
const MINUTE = 60_000

const track = (processingStatus: string) => ({
  artist: { id: 'ar1', username: 'Luma Vale' },
  cover: null,
  deletedAt: null,
  id: 't1',
  processingStatus,
  publishedAt: new Date('2026-01-01T00:00:00.000Z'),
  title: 'Afterglow',
})

interface Activity {
  deviceSeenAt?: Date
  playing?: { at: Date; status?: string }
  settings?: { privateSession: boolean; showListeningActivity: boolean }
}

const friend = (username: string, activity: Activity = {}) => ({
  avatar: null,
  createdAt: NOW,
  description: null,
  id: `id-${username}`,
  updatedAt: NOW,
  username,
  devices: activity.deviceSeenAt ? [{ lastSeenAt: activity.deviceSeenAt }] : [],
  playerState: activity.playing
    ? {
        currentTrack: track(activity.playing.status ?? 'READY'),
        isPlaying: true,
        updatedAt: activity.playing.at,
      }
    : null,
  settings: activity.settings ?? null,
})

type Friend = ReturnType<typeof friend>

describe('FriendsService.listFriends', () => {
  let service: FriendsService
  let prisma: PrismaMock

  /** The caller is userA of `asUserA` friendships and userB of `asUserB` ones. */
  const friendshipsOf = (
    asUserA: Array<{ createdAt: Date; userB: Friend }>,
    asUserB: Array<{ createdAt: Date; userA: Friend }> = [],
  ) =>
    prisma.friendship.findMany.mockImplementation(((args: { where: { userAId?: string } }) =>
      Promise.resolve(args.where.userAId ? asUserA : asUserB)) as never)

  /** Friends in this order of friendship age (oldest first), all with the caller as userA. */
  const befriendedInOrder = (...friends: Friend[]) =>
    friendshipsOf(
      friends.map((userB, index) => ({ createdAt: ago((100 - index) * MINUTE), userB })),
    )

  const usernames = async () => (await service.listFriends(ME)).map((f) => f.user.username)

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    prisma = prismaMock
    const producer = {} as unknown as NotificationsProducer
    service = new FriendsService(prisma, producer)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('puts a listening friend before an online one who was active more recently', async () => {
    befriendedInOrder(
      friend('amy', { deviceSeenAt: ago(10_000) }),
      friend('zed', { playing: { at: ago(MINUTE) } }),
    )

    await expect(usernames()).resolves.toEqual(['zed', 'amy'])
  })

  it('puts an online friend before an away one', async () => {
    befriendedInOrder(
      friend('amy', { deviceSeenAt: ago(5 * MINUTE) }),
      friend('zed', { deviceSeenAt: ago(30_000) }),
    )

    await expect(usernames()).resolves.toEqual(['zed', 'amy'])
  })

  it.each([
    ['never-seen friend comes first', ['amy', 'zoe']],
    ['never-seen friend comes last', ['zoe', 'amy']],
  ])('orders offline friends by last activity when the %s in the input', async (_, order) => {
    const byName: Record<string, Friend> = {
      amy: friend('amy'),
      zoe: friend('zoe', { deviceSeenAt: ago(60 * MINUTE) }),
    }
    befriendedInOrder(...order.map((name) => byName[name] as Friend))

    await expect(usernames()).resolves.toEqual(['zoe', 'amy'])
  })

  it('does not show a track that is not processed yet as playing', async () => {
    befriendedInOrder(friend('amy', { playing: { at: NOW, status: 'PROCESSING' } }))

    const [amy] = await service.listFriends(ME)

    expect(amy?.presence).toMatchObject({ nowPlaying: null, status: 'online' })
  })

  it.each([
    ['no settings saved', undefined, 't1'],
    ['listening activity hidden', { privateSession: false, showListeningActivity: false }, null],
    ['a private session running', { privateSession: true, showListeningActivity: true }, null],
  ])('shares the playing track with %s', async (_, settings, expected) => {
    befriendedInOrder(friend('amy', { playing: { at: NOW }, settings }))

    const [amy] = await service.listFriends(ME)

    expect(amy?.presence.nowPlaying?.id ?? null).toBe(expected)
  })

  it('keeps the 500 oldest friendships across both sides', async () => {
    const newer = Array.from({ length: 300 }, (_, i) => ({
      createdAt: ago((300 - i) * MINUTE),
      userB: friend(`new-${String(i).padStart(3, '0')}`),
    }))
    const older = Array.from({ length: 300 }, (_, i) => ({
      createdAt: ago((1000 - i) * MINUTE),
      userA: friend(`old-${String(i).padStart(3, '0')}`),
    }))
    friendshipsOf(newer, older)

    const names = await usernames()

    expect(names).toHaveLength(500)
    expect(names.filter((name) => name.startsWith('old-'))).toHaveLength(300)
    expect(names).toContain('new-199')
    expect(names).not.toContain('new-200')
  })

  it('selects presence data of the other person on both sides', async () => {
    friendshipsOf([])

    await service.listFriends(ME)

    expect(prisma.friendship.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { createdAt: true, userB: { select: FRIEND_SELECT } } }),
    )
    expect(prisma.friendship.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { createdAt: true, userA: { select: FRIEND_SELECT } } }),
    )
  })
})
