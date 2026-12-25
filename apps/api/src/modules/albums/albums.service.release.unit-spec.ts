import { rightsConfirmationRecord } from '@common/rights-confirmation'
import { NS } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { makeCacheMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { AlbumsService, type ReleaseAlbumInput } from './albums.service'

const PUBLISHED_AT = new Date('2026-11-20T09:00:00.000Z')

const buildInput = (overrides: Partial<ReleaseAlbumInput> = {}): ReleaseAlbumInput => ({
  artistId: 'artist-1',
  title: 'Glass Cities',
  type: 'ALBUM',
  cover: 'covers/glass.png',
  publishedAt: PUBLISHED_AT,
  trackIds: ['track-a', 'track-b', 'track-c'],
  genreIds: ['genre-1', 'genre-2'],
  ...overrides,
})

describe('AlbumsService release hooks', () => {
  let service: AlbumsService
  let cache: CacheService
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    cache = makeCacheMock()
    tx = mockDeep<Prisma.TransactionClient>()
    service = new AlbumsService(prismaMock, cache)
  })

  describe('createForRelease', () => {
    it('creates the published album with tracks in running order and returns its id', async () => {
      tx.album.create.mockResolvedValue({ id: 'album-9' } as never)

      const id = await service.createForRelease(tx, buildInput())

      expect(id).toBe('album-9')
      expect(tx.album.create).toHaveBeenCalledWith({
        data: {
          artistId: 'artist-1',
          title: 'Glass Cities',
          type: 'ALBUM',
          cover: 'covers/glass.png',
          releaseDate: PUBLISHED_AT,
          publishedAt: PUBLISHED_AT,
          totalTracks: 3,
          ...rightsConfirmationRecord(PUBLISHED_AT),
          tracks: {
            create: [
              { trackId: 'track-a', trackNumber: 1 },
              { trackId: 'track-b', trackNumber: 2 },
              { trackId: 'track-c', trackNumber: 3 },
            ],
          },
          genres: { create: [{ genreId: 'genre-1' }, { genreId: 'genre-2' }] },
        },
        select: { id: true },
      })
    })
  })

  describe('setReleaseAlbumVisibility', () => {
    it('publishes the album at the given time', async () => {
      await service.setReleaseAlbumVisibility(tx, 'album-1', PUBLISHED_AT)

      expect(tx.album.update).toHaveBeenCalledWith({
        where: { id: 'album-1' },
        data: { publishedAt: PUBLISHED_AT },
      })
    })

    it('hides the album with a null publish time', async () => {
      await service.setReleaseAlbumVisibility(tx, 'album-1', null)

      expect(tx.album.update).toHaveBeenCalledWith({
        where: { id: 'album-1' },
        data: { publishedAt: null },
      })
    })
  })

  describe('updateReleaseAlbumDetails', () => {
    it('writes the approved title and cover to that album', async () => {
      await service.updateReleaseAlbumDetails(tx, 'album-1', { title: 'New', cover: 'c.png' })

      expect(tx.album.update).toHaveBeenCalledWith({
        where: { id: 'album-1' },
        data: { title: 'New', cover: 'c.png' },
      })
    })
  })

  describe('deleteReleaseAlbum', () => {
    it('soft-deletes the album and takes it offline', async () => {
      const deletedAt = new Date('2026-12-01T00:00:00.000Z')

      await service.deleteReleaseAlbum(tx, 'album-1', deletedAt)

      expect(tx.album.update).toHaveBeenCalledWith({
        where: { id: 'album-1' },
        data: { deletedAt, publishedAt: null },
      })
    })
  })

  describe('invalidateCatalogueCaches', () => {
    it('drops the album and search caches', async () => {
      await service.invalidateCatalogueCaches()

      expect(cache.invalidate).toHaveBeenCalledWith(NS.ALBUMS)
      expect(cache.invalidate).toHaveBeenCalledWith(NS.SEARCH)
    })
  })
})
