import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { PUBLIC_ARTIST_SELECT } from '@modules/artists/orm'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { PersonalTopService, type TimeRange } from './personal-top.service'

const NOW = new Date('2026-10-19T12:00:00.000Z')
const DAY_MS = 86_400_000

/** The window start passed into the ranking query. */
const windowStart = (prisma: PrismaMock) => {
  const [query] = prisma.queryRaw.mock.calls[0] as [Prisma.Sql]
  return query.values.find((value): value is Date => value instanceof Date)
}

describe('PersonalTopService queries', () => {
  let service: PersonalTopService
  let prisma: PrismaMock

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] })
    resetPrismaMock()
    prisma = prismaMock
    service = new PersonalTopService(prisma)
    prisma.track.findMany.mockResolvedValue([] as never)
    prisma.artist.findMany.mockResolvedValue([] as never)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it.each<[TimeRange, number]>([
    ['short', 28],
    ['medium', 180],
    ['long', 3650],
  ])('limits the %s track window to the last %i days', async (range, days) => {
    prisma.queryRaw.mockResolvedValueOnce([] as never).mockResolvedValueOnce([] as never)

    await service.getTopTracks('user-1', range)

    expect(windowStart(prisma)).toEqual(new Date(NOW.getTime() - days * DAY_MS))
  })

  it('limits the artist window the same way', async () => {
    prisma.queryRaw.mockResolvedValueOnce([] as never).mockResolvedValueOnce([] as never)

    await service.getTopArtists('user-1', 'short')

    expect(windowStart(prisma)).toEqual(new Date(NOW.getTime() - 28 * DAY_MS))
  })

  it('hydrates only the ranked, non-deleted tracks with their public artist', async () => {
    prisma.queryRaw
      .mockResolvedValueOnce([
        { id: 'track-1', plays: 4n },
        { id: 'track-2', plays: 2n },
      ] as never)
      .mockResolvedValueOnce([{ total: 2n }] as never)

    await service.getTopTracks('user-1', 'short')

    expect(prisma.track.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['track-1', 'track-2'] }, deletedAt: null },
      include: { artist: { select: { id: true, username: true, avatar: true } } },
    })
  })

  it('hydrates only the ranked, non-deleted artists with the public select', async () => {
    prisma.queryRaw
      .mockResolvedValueOnce([{ id: 'artist-1', plays: 3n }] as never)
      .mockResolvedValueOnce([{ total: 1n }] as never)

    await service.getTopArtists('user-1', 'medium')

    expect(prisma.artist.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['artist-1'] }, deletedAt: null },
      select: PUBLIC_ARTIST_SELECT,
    })
  })

  it('reports a zero total when the count query returns no row', async () => {
    prisma.queryRaw.mockResolvedValueOnce([] as never).mockResolvedValueOnce([] as never)

    await expect(service.getTopTracks('user-1', 'short')).resolves.toMatchObject({
      data: [],
      total: 0,
    })
    prisma.queryRaw.mockResolvedValueOnce([] as never).mockResolvedValueOnce([] as never)
    await expect(service.getTopArtists('user-1', 'short')).resolves.toMatchObject({
      data: [],
      total: 0,
    })
  })
})
