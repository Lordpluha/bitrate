import { NS, TTL } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { PUBLIC_ALBUM_WHERE } from '@modules/albums/orm'
import type { CoListeningEngine } from '@modules/recommendations/serving/co-listening-engine.service'
import type { NotInterestedService } from '@modules/recommendations/taste/not-interested.service'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { DiscoveryService } from './discovery.service'
import type { PersonalTopService } from './personal-top.service'

const DAY_MS = 24 * 60 * 60 * 1000
const NOW = Date.UTC(2026, 10, 1, 9)

describe('DiscoveryService feed', () => {
  let service: DiscoveryService
  let prisma: PrismaMock
  let cache: DeepMockProxy<CacheService>
  let personalTop: DeepMockProxy<PersonalTopService>
  let notInterested: DeepMockProxy<NotInterestedService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    cache = mockDeep<CacheService>()
    cache.wrap.mockImplementation((_namespace, _key, _ttl, loader) => loader())
    personalTop = mockDeep<PersonalTopService>()
    notInterested = mockDeep<NotInterestedService>()
    /* the genre engine: co-listening is switched off */
    const coListening = { enabled: false, personalTracks: jest.fn(), closestArtistIds: jest.fn() }
    service = new DiscoveryService(
      prisma,
      cache,
      personalTop,
      notInterested,
      coListening as unknown as CoListeningEngine,
    )
    jest.spyOn(Date, 'now').mockReturnValue(NOW)
    prisma.queryRaw.mockResolvedValue([] as never)
    prisma.track.findMany.mockResolvedValue([])
    prisma.album.findMany.mockResolvedValue([])
    prisma.playlist.findMany.mockResolvedValue([])
    notInterested.hiddenIds.mockResolvedValue({ trackIds: [], artistIds: [] })
    personalTop.getTopTracks.mockResolvedValue({ data: [] } as never)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const trackWhere = () => prisma.track.findMany.mock.calls[0]?.[0]?.where

  it('keys the cache by user and explicit-content preference', async () => {
    prisma.userSettings.findUnique.mockResolvedValue({ explicitContent: false } as never)

    await service.getFeed('user-1')

    expect(cache.wrap).toHaveBeenCalledWith(
      NS.RECOMMENDATIONS,
      'feed:genre:user-1:clean',
      TTL.SHORT,
      expect.any(Function),
    )
  })

  it('keys a guest feed as anonymous', async () => {
    await service.getFeed()

    expect(cache.wrap).toHaveBeenCalledWith(
      NS.RECOMMENDATIONS,
      'feed:genre:anonymous:all',
      TTL.SHORT,
      expect.any(Function),
    )
  })

  it('gives guests public tracks with no genre preference', async () => {
    await service.getFeed()

    expect(trackWhere()).toEqual({ ...PUBLIC_TRACK_WHERE })
    expect(prisma.queryRaw).not.toHaveBeenCalled()
    expect(personalTop.getTopTracks).not.toHaveBeenCalled()
  })

  it('narrows recommended tracks to the genres the user played over the last 90 days', async () => {
    prisma.queryRaw.mockResolvedValue([{ genreId: 'genre-1' }, { genreId: 'genre-2' }] as never)

    await service.getFeed('user-1')

    expect(trackWhere()).toEqual({
      ...PUBLIC_TRACK_WHERE,
      genres: { some: { genreId: { in: ['genre-1', 'genre-2'] } } },
    })
    const genreQuery = prisma.queryRaw.mock.calls[0]?.[0] as Prisma.Sql
    expect(genreQuery.values).toContain('user-1')
    expect(genreQuery.values).toContainEqual(new Date(NOW - 90 * DAY_MS))
  })

  it('does not narrow by genre for a user without recent listening', async () => {
    await service.getFeed('user-1')

    expect(trackWhere()).not.toHaveProperty('genres')
  })

  it('reads the hidden items of the signed-in listener', async () => {
    await service.getFeed('user-1')

    expect(notInterested.hiddenIds).toHaveBeenCalledWith('user-1')
  })

  it('queries each section with its ordering, size and public projection', async () => {
    await service.getFeed()

    expect(prisma.track.findMany).toHaveBeenCalledWith({
      where: { ...PUBLIC_TRACK_WHERE },
      orderBy: [{ popularity: 'desc' }, { playCount: 'desc' }],
      take: 20,
      include: {
        artist: { select: { id: true, username: true, avatar: true } },
        genres: { include: { genre: true } },
      },
    })
    expect(prisma.album.findMany).toHaveBeenCalledWith({
      where: PUBLIC_ALBUM_WHERE,
      orderBy: [{ releaseDate: 'desc' }, { createdAt: 'desc' }],
      take: 12,
      include: { artist: { select: { id: true, username: true, avatar: true } } },
    })
    expect(prisma.playlist.findMany).toHaveBeenCalledWith({
      where: { isPublic: true, deletedAt: null },
      orderBy: [{ followersCount: 'desc' }, { updatedAt: 'desc' }],
      take: 12,
      include: {
        user: { select: { id: true, username: true, avatar: true } },
        _count: { select: { tracks: true } },
      },
    })
  })

  it('returns three sections for a guest', async () => {
    const tracks = [{ id: 'track-1' }]
    const albums = [{ id: 'album-1' }]
    const playlists = [{ id: 'playlist-1' }]
    prisma.track.findMany.mockResolvedValue(tracks as never)
    prisma.album.findMany.mockResolvedValue(albums as never)
    prisma.playlist.findMany.mockResolvedValue(playlists as never)

    const result = await service.getFeed()

    expect(result).toEqual({
      sections: [
        { id: 'made-for-you', title: 'Made For You', items: tracks },
        { id: 'new-releases', title: 'New Releases', items: albums },
        { id: 'popular-playlists', title: 'Popular playlists', items: playlists },
      ],
    })
  })

  it("adds the listener's short-term top tracks as On Repeat", async () => {
    const top = [{ id: 'track-5' }]
    personalTop.getTopTracks.mockResolvedValue({ data: top } as never)

    const result = await service.getFeed('user-1')

    expect(personalTop.getTopTracks).toHaveBeenCalledWith('user-1', 'short', 1, 12)
    expect(result.sections).toHaveLength(4)
    expect(result.sections[3]).toEqual({ id: 'on-repeat', title: 'On Repeat', items: top })
  })
})
