import type { PrismaService } from '@infra/prisma/prisma.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { ArtistAnalyticsService } from './artist-analytics.service'

const NOW = new Date('2026-03-10T15:30:00Z')
const FROM = new Date('2026-03-04T00:00:00Z')
const EXTERNAL = ['SPOTIFY', 'APPLE_MUSIC', 'YOUTUBE_MUSIC'].map((source) => ({
  source,
  state: 'NOT_CONNECTED',
}))

function sqlValues(prisma: DeepMockProxy<PrismaService>, call: number): unknown[] {
  const query = prisma.queryRaw.mock.calls[call]?.[0]
  if (!(query && 'sql' in query)) throw new Error('Expected a parameterized SQL query')
  return query.values
}

describe('Artist analytics overview', () => {
  let prisma: DeepMockProxy<PrismaService>
  let service: ArtistAnalyticsService

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    prisma = mockDeep<PrismaService>()
    service = new ArtistAnalyticsService(prisma)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const emptyOverview = (state: string) => ({
    state,
    period: { from: FROM, to: NOW, days: 7, timezone: 'UTC' },
    freshness: NOW,
    totals: null,
    previous: null,
    daily: [],
    topTracks: [],
    external: EXTERNAL,
  })

  it('reads NO_TRACKS for an artist without live tracks', async () => {
    prisma.track.count.mockResolvedValue(0)

    await expect(service.overview('artist-1', { days: 7 })).resolves.toEqual(
      emptyOverview('NO_TRACKS'),
    )
    expect(prisma.track.count).toHaveBeenCalledWith({
      where: { artistId: 'artist-1', deletedAt: null },
    })
    expect(prisma.listeningHistory.count).not.toHaveBeenCalled()
  })

  it('reads NO_DATA_YET when no live track was ever played', async () => {
    prisma.track.count.mockResolvedValue(2)
    prisma.listeningHistory.count.mockResolvedValue(0)

    await expect(service.overview('artist-1', { days: 7 })).resolves.toEqual(
      emptyOverview('NO_DATA_YET'),
    )
    expect(prisma.listeningHistory.count).toHaveBeenCalledWith({
      where: { track: { artistId: 'artist-1', deletedAt: null } },
      take: 1,
    })
    expect(prisma.queryRaw).not.toHaveBeenCalled()
  })

  describe('with plays', () => {
    beforeEach(() => {
      prisma.track.count.mockResolvedValue(2)
      prisma.listeningHistory.count.mockResolvedValue(1)
      prisma.queryRaw
        .mockResolvedValueOnce([{ plays: 10n, listeners: 4n }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ day: new Date('2026-03-09T00:00:00Z'), plays: 6n }])
        .mockResolvedValueOnce([
          { id: 'track-1', title: 'One', cover: null, plays: 10n, listeners: 4n },
        ])
    })

    it('fills every day of the period and compares with the previous one', async () => {
      await expect(service.overview('artist-1', { days: 7 })).resolves.toEqual({
        state: 'READY',
        period: { from: FROM, to: NOW, days: 7, timezone: 'UTC' },
        freshness: NOW,
        totals: { plays: 10, listeners: 4 },
        previous: { plays: 0, listeners: 0 },
        daily: [
          { date: '2026-03-04', plays: 0 },
          { date: '2026-03-05', plays: 0 },
          { date: '2026-03-06', plays: 0 },
          { date: '2026-03-07', plays: 0 },
          { date: '2026-03-08', plays: 0 },
          { date: '2026-03-09', plays: 6 },
          { date: '2026-03-10', plays: 0 },
        ],
        topTracks: [{ trackId: 'track-1', title: 'One', cover: null, plays: 10, listeners: 4 }],
        external: EXTERNAL,
      })
    })

    it('reads the previous period as the same number of days just before', async () => {
      await service.overview('artist-1', { days: 7 })

      expect(sqlValues(prisma, 0)).toEqual(['artist-1', FROM])
      expect(sqlValues(prisma, 1)).toEqual(['artist-1', new Date('2026-02-25T00:00:00Z'), FROM])
    })
  })
})
