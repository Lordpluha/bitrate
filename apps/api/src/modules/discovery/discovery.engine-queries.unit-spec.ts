import type { CacheService } from '@infra/cache/cache.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { PUBLIC_ARTIST_SELECT } from '@modules/artists/orm'
import type { CoListeningEngine } from '@modules/recommendations/serving/co-listening-engine.service'
import { NotInterestedService } from '@modules/recommendations/taste/not-interested.service'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { DiscoveryService } from './discovery.service'
import { PersonalTopService } from './personal-top.service'

describe('DiscoveryService queries around the recommendation engine', () => {
  let service: DiscoveryService
  let cache: ReturnType<typeof mockDeep<CacheService>>
  let engine: { enabled: boolean; personalTracks: jest.Mock; closestArtistIds: jest.Mock }

  beforeEach(() => {
    resetPrismaMock()
    engine = { enabled: false, personalTracks: jest.fn(), closestArtistIds: jest.fn() }
    cache = mockDeep<CacheService>()
    cache.wrap.mockImplementation((_namespace, _key, _ttl, loader) => loader())
    service = new DiscoveryService(
      prismaMock,
      cache,
      new PersonalTopService(prismaMock),
      new NotInterestedService(prismaMock),
      engine as unknown as CoListeningEngine,
    )
    prismaMock.track.findMany.mockResolvedValue([])
    prismaMock.album.findMany.mockResolvedValue([])
    prismaMock.playlist.findMany.mockResolvedValue([])
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('caches the guest feed under one anonymous key', async () => {
    await service.getFeed()

    expect(cache.wrap.mock.calls[0]?.[1]).toBe('feed:genre:anonymous:all')
  })

  it('ranks the genre feed by popularity and loads each track with its artist and genres', async () => {
    await service.getFeed()

    expect(prismaMock.track.findMany.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        orderBy: [{ popularity: 'desc' }, { playCount: 'desc' }],
        take: 20,
        include: {
          artist: { select: { id: true, username: true, avatar: true } },
          genres: { include: { genre: true } },
        },
      }),
    )
  })

  it('loads the closest artists by id with their public fields and genres', async () => {
    engine.enabled = true
    engine.closestArtistIds.mockImplementation(async () => ['b', 'a'])
    prismaMock.artist.findFirst.mockResolvedValue({ genres: [] } as never)
    prismaMock.artist.findMany.mockResolvedValue([{ id: 'a' }, { id: 'b' }] as never)

    await service.getRelatedArtists('artist-1', 2)

    expect(engine.closestArtistIds).toHaveBeenCalledWith('artist-1', 2)
    expect(prismaMock.artist.findMany.mock.calls[0]?.[0]).toEqual({
      where: { id: { in: ['b', 'a'] }, deletedAt: null },
      select: { ...PUBLIC_ARTIST_SELECT, genres: { include: { genre: true } } },
    })
  })

  it('asks only for genre neighbours while the engine is off', async () => {
    prismaMock.artist.findFirst.mockResolvedValue({ genres: [] } as never)
    prismaMock.artist.findMany.mockResolvedValue([])

    await service.getRelatedArtists('artist-1', 2)

    expect(engine.closestArtistIds).not.toHaveBeenCalled()
    expect(prismaMock.artist.findMany).toHaveBeenCalledTimes(1)
    expect(prismaMock.artist.findMany.mock.calls[0]?.[0]?.where).toEqual(
      expect.objectContaining({ id: { notIn: ['artist-1'] } }),
    )
  })
})
