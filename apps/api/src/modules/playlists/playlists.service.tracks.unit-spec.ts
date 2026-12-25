import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildPlaylist, buildPlaylistWithTracks } from './__tests__/fixtures/playlists.fixtures'
import { PlaylistsService } from './playlists.service'

const TRACK_ID = '00000000-0000-0000-0000-000000000001'

describe('PlaylistsService ownership and track membership', () => {
  let service: PlaylistsService
  let prisma: PrismaMock
  let cache: DeepMockProxy<CacheService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    cache = mockDeep<CacheService>()
    service = new PlaylistsService(prisma, cache)
  })

  describe('owner check', () => {
    it('forbids changing another user playlist', async () => {
      prisma.playlist.findFirst.mockResolvedValue(buildPlaylist({ userId: 'user-2' }))

      await expect(service.update('user-1', 'playlist-1', { title: 'x' })).rejects.toThrow(
        ForbiddenException,
      )
      expect(prisma.playlist.findFirst).toHaveBeenCalledWith({
        where: { id: 'playlist-1', deletedAt: null },
        select: { userId: true },
      })
      expect(prisma.playlist.update).not.toHaveBeenCalled()
    })

    it('reports a missing playlist on delete as plainly not found', async () => {
      prisma.playlist.findFirst.mockResolvedValue(null)

      const request = service.delete('user-1', 'playlist-1')

      await expect(request).rejects.toThrow(NotFoundException)
      await expect(request).rejects.toThrow(/^Playlist not found$/)
      expect(prisma.playlist.update).not.toHaveBeenCalled()
    })

    it('hides a foreign playlist behind 404 when changing its tracks', async () => {
      prisma.playlist.findFirst.mockResolvedValue(null)

      const request = service.removeTrack('user-1', 'playlist-1', TRACK_ID)

      await expect(request).rejects.toThrow(NotFoundException)
      await expect(request).rejects.toThrow('Playlist not found or not owned by user')
      expect(prisma.playlist.findFirst).toHaveBeenCalledWith({
        where: { id: 'playlist-1', deletedAt: null, userId: 'user-1' },
        select: { userId: true },
      })
      expect(prisma.playlistTrack.findFirst).not.toHaveBeenCalled()
    })
  })

  describe('removeTrack', () => {
    beforeEach(() => {
      prisma.playlist.findFirst.mockResolvedValue(buildPlaylistWithTracks({ userId: 'user-1' }))
    })

    it('rejects a track the playlist does not hold', async () => {
      prisma.playlistTrack.findFirst.mockResolvedValue(null)

      await expect(service.removeTrack('user-1', 'playlist-1', TRACK_ID)).rejects.toThrow(
        NotFoundException,
      )
      expect(prisma.$transaction).not.toHaveBeenCalled()
    })

    it('deletes the first occurrence and touches the playlist in one transaction', async () => {
      prisma.playlistTrack.findFirst.mockResolvedValue({ id: 'membership-1' } as never)
      prisma.playlistTrack.delete.mockReturnValue('delete-query' as never)
      prisma.playlist.update.mockReturnValue('touch-query' as never)

      const result = await service.removeTrack('user-1', 'playlist-1', TRACK_ID)

      expect(prisma.playlistTrack.findFirst).toHaveBeenCalledWith({
        where: { playlistId: 'playlist-1', trackId: TRACK_ID },
        orderBy: { position: 'asc' },
      })
      expect(prisma.playlistTrack.delete).toHaveBeenCalledWith({ where: { id: 'membership-1' } })
      expect(prisma.playlist.update).toHaveBeenCalledWith({
        where: { id: 'playlist-1' },
        data: { updatedAt: expect.any(Date) },
      })
      expect(prisma.$transaction).toHaveBeenCalledWith(['delete-query', 'touch-query'])
      expect(cache.invalidate).toHaveBeenCalled()
      expect(result.id).toBe('playlist-1')
    })
  })

  describe('addTracks', () => {
    beforeEach(() => {
      prisma.playlist.findFirst.mockResolvedValue(buildPlaylistWithTracks({ userId: 'user-1' }))
    })

    it('rejects a batch with a track that is not ready', async () => {
      prisma.track.count.mockResolvedValue(1)

      const request = service.addTracks('user-1', 'playlist-1', {
        trackIds: [TRACK_ID, '00000000-0000-0000-0000-000000000002'],
      })

      await expect(request).rejects.toThrow(BadRequestException)
      expect(prisma.track.count).toHaveBeenCalledWith({
        where: {
          id: { in: [TRACK_ID, '00000000-0000-0000-0000-000000000002'] },
          processingStatus: 'READY',
          deletedAt: null,
          publishedAt: { not: null },
        },
      })
      expect(prisma.$transaction).not.toHaveBeenCalled()
    })

    it('starts an empty playlist at position 0 and touches it', async () => {
      prisma.$transaction.mockImplementation(async (callback: unknown) =>
        (callback as (tx: PrismaMock) => unknown)(prisma),
      )
      prisma.track.count.mockResolvedValue(1)
      prisma.playlistTrack.findMany.mockResolvedValue([])
      prisma.playlistTrack.findFirst.mockResolvedValue(null)

      await service.addTracks('user-1', 'playlist-1', { trackIds: [TRACK_ID] })

      expect(prisma.playlistTrack.findFirst).toHaveBeenCalledWith({
        where: { playlistId: 'playlist-1' },
        orderBy: { position: 'desc' },
        select: { position: true },
      })
      expect(prisma.playlistTrack.createMany).toHaveBeenCalledWith({
        data: [{ playlistId: 'playlist-1', trackId: TRACK_ID, addedById: 'user-1', position: 0 }],
      })
      expect(prisma.playlist.update).toHaveBeenCalledWith({
        where: { id: 'playlist-1' },
        data: { updatedAt: expect.any(Date) },
      })
    })
  })
})
