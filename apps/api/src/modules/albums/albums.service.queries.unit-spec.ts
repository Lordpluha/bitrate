import { NS } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { makeCacheMock, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildAlbum } from './__tests__/fixtures/albums.fixtures'
import { AlbumsService } from './albums.service'

const LIVE = { deletedAt: null, publishedAt: { not: null } }

const albumRow = (trackId: string, id: string, releaseDate: string) => ({
  trackId,
  album: { id, title: id, releaseDate: new Date(releaseDate), createdAt: new Date(releaseDate) },
})

describe('AlbumsService queries', () => {
  let service: AlbumsService
  let prisma: PrismaMock
  let cache: CacheService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    cache = makeCacheMock()
    service = new AlbumsService(prisma, cache)
  })

  describe('findAll', () => {
    beforeEach(() => {
      prisma.$transaction.mockResolvedValue([[], 0] as never)
    })

    it("filters the page and its total to one artist's live albums", async () => {
      await service.findAll({ artistId: 'artist-7' })

      const where = { ...LIVE, artistId: 'artist-7' }
      expect(prisma.album.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }))
      expect(prisma.album.count).toHaveBeenCalledWith({ where })
    })

    it('caches each title and artist filter under its own key', async () => {
      await service.findAll({ page: 2, limit: 5, title: 'rock', artistId: 'artist-7' })

      expect(cache.wrap).toHaveBeenCalledWith(
        NS.ALBUMS,
        'list:2:5:rock:artist-7',
        expect.any(Number),
        expect.any(Function),
      )
    })

    it('caches the unfiltered list under empty filter slots', async () => {
      await service.findAll({})

      expect(cache.wrap).toHaveBeenCalledWith(
        NS.ALBUMS,
        'list:1:10::',
        expect.any(Number),
        expect.any(Function),
      )
    })
  })

  describe('findForTracks', () => {
    it('reads each membership with the album fields the answer needs', async () => {
      prisma.albumTrack.findMany.mockResolvedValue([] as never)

      await service.findForTracks(['track-a'])

      expect(prisma.albumTrack.findMany).toHaveBeenCalledWith({
        where: { trackId: { in: ['track-a'] }, album: LIVE },
        select: {
          trackId: true,
          album: { select: { id: true, title: true, releaseDate: true, createdAt: true } },
        },
      })
    })

    it('keeps the earlier album when a later one follows it', async () => {
      prisma.albumTrack.findMany.mockResolvedValue([
        albumRow('track-a', 'original', '2025-01-10'),
        albumRow('track-a', 'deluxe', '2026-06-01'),
      ] as never)

      const { data } = await service.findForTracks(['track-a'])

      expect(data[0]?.album?.id).toBe('original')
    })

    it('keeps the first album seen when two share a date', async () => {
      prisma.albumTrack.findMany.mockResolvedValue([
        albumRow('track-a', 'first', '2025-01-10'),
        albumRow('track-a', 'second', '2025-01-10'),
      ] as never)

      const { data } = await service.findForTracks(['track-a'])

      expect(data[0]?.album?.id).toBe('first')
    })
  })

  describe.each([
    ['like', (s: AlbumsService) => s.like('user-1', 'album-1')],
    ['unlike', (s: AlbumsService) => s.unlike('user-1', 'album-1')],
  ] as const)('%s', (_name, act) => {
    it('looks the album up among live albums by id', async () => {
      prisma.album.findFirst.mockResolvedValue(buildAlbum())

      await act(service)

      expect(prisma.album.findFirst).toHaveBeenCalledWith({ where: { id: 'album-1', ...LIVE } })
    })

    it('throws NotFoundException and writes nothing when the album is not live', async () => {
      prisma.album.findFirst.mockResolvedValue(null)

      await expect(act(service)).rejects.toBeInstanceOf(NotFoundException)
      expect(prisma.userLikedAlbum.upsert).not.toHaveBeenCalled()
      expect(prisma.userLikedAlbum.deleteMany).not.toHaveBeenCalled()
    })
  })
})
