import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { buildPlaylist, buildPlaylistWithTracks } from './__tests__/fixtures/playlists.fixtures'
import { PlaylistsService } from './playlists.service'

const PUBLIC_TRACK = {
  processingStatus: 'READY' as const,
  deletedAt: null,
  publishedAt: { not: null },
}

describe('PlaylistsService reads', () => {
  let service: PlaylistsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new PlaylistsService(prisma, mockDeep<CacheService>())
  })

  it('getById rejects a missing or deleted playlist with 404', async () => {
    prisma.playlist.findFirst.mockResolvedValue(null)

    await expect(service.getById('playlist-1')).rejects.toThrow(NotFoundException)
  })

  it('getByIdPopulated rejects a playlist the caller cannot see with 404', async () => {
    prisma.playlist.findFirst.mockResolvedValue(null)

    await expect(service.getByIdPopulated('playlist-1', 'user-2')).rejects.toThrow(
      NotFoundException,
    )
  })

  it('getByIdPopulated flattens each membership into its track with the membership id', async () => {
    const addedAt = new Date('2026-10-01T00:00:00.000Z')
    const track = { id: 'track-1', title: 'Song' }
    const membership = {
      id: 'membership-1',
      playlistId: 'playlist-1',
      trackId: 'track-1',
      position: 2,
      addedById: 'user-1',
      addedAt,
      track,
    }
    const playlist = buildPlaylistWithTracks({ tracks: [membership] as never })
    prisma.playlist.findFirst.mockResolvedValue(playlist)

    const result = await service.getByIdPopulated('playlist-1')

    expect(result.tracks).toEqual([
      {
        id: 'track-1',
        title: 'Song',
        playlistId: 'playlist-1',
        trackId: 'track-1',
        position: 2,
        addedById: 'user-1',
        addedAt,
        playlistTrackId: 'membership-1',
      },
    ])
    expect(result.id).toBe('playlist-1')
  })

  describe('getMine', () => {
    const findQuery = 'find-query'
    const countQuery = 'count-query'

    beforeEach(() => {
      prisma.playlist.findMany.mockReturnValue(findQuery as never)
      prisma.playlist.count.mockReturnValue(countQuery as never)
    })

    it('lists the user active playlists with a ready-track preview, latest change first', async () => {
      prisma.$transaction.mockResolvedValue([[], 0] as never)

      await service.getMine('user-1')

      const where = { userId: 'user-1', deletedAt: null }
      expect(prisma.playlist.findMany).toHaveBeenCalledWith({
        where,
        include: {
          tracks: {
            where: { track: PUBLIC_TRACK },
            orderBy: { position: 'asc' },
            take: 4,
            select: { track: { select: { id: true, title: true, cover: true } } },
          },
          _count: { select: { tracks: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: 0,
        take: 20,
      })
      expect(prisma.playlist.count).toHaveBeenCalledWith({ where })
      expect(prisma.$transaction).toHaveBeenCalledWith([findQuery, countQuery])
    })

    it('pages by the given page and limit', async () => {
      prisma.$transaction.mockResolvedValue([[], 7] as never)

      const result = await service.getMine('user-1', { page: 3, limit: 5 })

      expect(prisma.playlist.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 5 }),
      )
      expect(result).toEqual({ data: [], total: 7, page: 3, limit: 5 })
    })

    it('returns each playlist with its preview tracks unwrapped', async () => {
      const playlist = buildPlaylist()
      const cover = { id: 'track-1', title: 'Song', cover: 'c.png' }
      const row = { ...playlist, tracks: [{ track: cover }], _count: { tracks: 9 } }
      prisma.$transaction.mockResolvedValue([[row], 1] as never)

      const result = await service.getMine('user-1')

      expect(result).toEqual({
        data: [{ ...playlist, tracks: [cover], _count: { tracks: 9 } }],
        total: 1,
        page: 1,
        limit: 20,
      })
    })
  })
})
