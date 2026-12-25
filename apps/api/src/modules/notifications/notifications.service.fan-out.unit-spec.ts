import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { NotificationsService } from './notifications.service'

type CreateManyArgs = { data: { userId: string }[] }

const followers = (count: number) => Array.from({ length: count }, (_, i) => ({ userId: `u${i}` }))

describe('NotificationsService new release fan-out', () => {
  let service: NotificationsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new NotificationsService(prisma)
    prisma.track.findFirst.mockResolvedValue({
      id: 't1',
      title: 'Night Signal',
      artist: { id: 'ar1', username: 'Mira Sol' },
    } as never)
    prisma.notification.findMany.mockResolvedValue([])
  })

  const batches = () =>
    prisma.notification.createMany.mock.calls.map((call) => (call[0] as CreateManyArgs).data)

  it('inserts a thousand followers in a single batch', async () => {
    prisma.userFollowedArtist.findMany.mockResolvedValue(followers(1000) as never)

    await service.notifyNewRelease({ trackId: 't1' })

    expect(batches().map((rows) => rows.length)).toEqual([1000])
  })

  it('splits larger audiences into batches of a thousand without overlap', async () => {
    prisma.userFollowedArtist.findMany.mockResolvedValue(followers(2001) as never)

    await service.notifyNewRelease({ trackId: 't1' })

    const sent = batches()
    expect(sent.map((rows) => rows.length)).toEqual([1000, 1000, 1])
    expect(sent[1]?.[0]?.userId).toBe('u1000')
    expect(sent[2]?.[0]?.userId).toBe('u2000')
  })

  it('skips a release without an identifying key', async () => {
    prisma.track.findFirst.mockResolvedValue({
      id: '',
      title: 'Night Signal',
      artist: { id: 'ar1', username: 'Mira Sol' },
    } as never)
    prisma.userFollowedArtist.findMany.mockResolvedValue(followers(2) as never)

    await service.notifyNewRelease({ trackId: '' })

    expect(prisma.notification.findMany).not.toHaveBeenCalled()
    expect(prisma.notification.createMany).not.toHaveBeenCalled()
  })
})
