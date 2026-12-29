import { NS, TTL } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import type { CoListeningEngine } from '@modules/recommendations/serving/co-listening-engine.service'
import type { NotInterestedService } from '@modules/recommendations/taste/not-interested.service'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { type ChartScope, DiscoveryService } from './discovery.service'
import type { PersonalTopService } from './personal-top.service'

const COUNTRY_FILTER = 'LOWER(a."country") = LOWER('

describe('DiscoveryService charts', () => {
  let service: DiscoveryService
  let prisma: PrismaMock
  let cache: DeepMockProxy<CacheService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    cache = mockDeep<CacheService>()
    cache.wrap.mockImplementation((_namespace, _key, _ttl, loader) => loader())
    service = new DiscoveryService(
      prisma,
      cache,
      mockDeep<PersonalTopService>(),
      mockDeep<NotInterestedService>(),
      mockDeep<CoListeningEngine>(),
    )
    prisma.track.findMany.mockResolvedValue([])
    prisma.artist.findMany.mockResolvedValue([])
  })

  const stubEmptyRanking = () => {
    prisma.queryRaw.mockResolvedValueOnce([] as never).mockResolvedValueOnce([] as never)
  }
  const rawSql = () =>
    prisma.queryRaw.mock.calls.map(([query]) => (query as Prisma.Sql).strings.join(' '))

  it('keys the track chart cache by country and genre', async () => {
    prisma.genre.findUnique.mockResolvedValue({ id: 'genre-1' } as never)
    stubEmptyRanking()

    await service.getCharts('country', 'UA', 2, 30, 'house')

    expect(cache.wrap).toHaveBeenCalledWith(
      NS.CHARTS,
      'history-v2:country:UA:house:2:30',
      TTL.MEDIUM,
      expect.any(Function),
    )
  })

  it('keys an unfiltered track chart as global and all genres', async () => {
    stubEmptyRanking()

    await service.getCharts('global', undefined)

    expect(cache.wrap).toHaveBeenCalledWith(
      NS.CHARTS,
      'history-v2:global:global:all:1:50',
      TTL.MEDIUM,
      expect.any(Function),
    )
  })

  it('hydrates ranked ids with public tracks of live artists', async () => {
    prisma.queryRaw
      .mockResolvedValueOnce([
        { id: 'track-2', plays: 3n },
        { id: 'track-1', plays: 1n },
      ] as never)
      .mockResolvedValueOnce([{ total: 2n }] as never)

    await service.getCharts('global', undefined)

    expect(prisma.track.findMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['track-2', 'track-1'] },
        ...PUBLIC_TRACK_WHERE,
        artist: { deletedAt: null },
      },
      include: { artist: { select: { id: true, username: true, avatar: true } } },
    })
  })

  it('reports an empty track chart when the count query returns no row', async () => {
    stubEmptyRanking()

    const result = await service.getCharts('global', undefined, 1, 10)

    expect(result).toEqual({ data: [], total: 0, page: 1, limit: 10 })
  })

  it('reports an empty artist chart when the count query returns no row', async () => {
    stubEmptyRanking()

    const result = await service.getArtistCharts('global', undefined, 1, 10)

    expect(result).toEqual({ data: [], total: 0, page: 1, limit: 10 })
  })

  it.each<[ChartScope, string | undefined]>([
    ['global', 'UA'],
    ['viral', 'UA'],
    ['country', undefined],
  ])('applies no country filter for scope %s and country %s', async (scope, country) => {
    stubEmptyRanking()

    await service.getCharts(scope, country)

    for (const sql of rawSql()) expect(sql).not.toContain(COUNTRY_FILTER)
  })

  it('applies the country filter only for the country scope with a country', async () => {
    stubEmptyRanking()

    await service.getArtistCharts('country', 'UA')

    for (const sql of rawSql()) expect(sql).toContain(COUNTRY_FILTER)
  })
})
