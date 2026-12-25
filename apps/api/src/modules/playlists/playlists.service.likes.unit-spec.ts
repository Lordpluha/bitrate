import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildPlaylist } from './__tests__/fixtures/playlists.fixtures'
import { PlaylistsService } from './playlists.service'

const recordNotFound = () =>
  new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })

describe('PlaylistsService likes', () => {
  let service: PlaylistsService
  let prisma: PrismaMock
  let cache: DeepMockProxy<CacheService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (tx: PrismaMock) => unknown)(prisma),
    )
    cache = mockDeep<CacheService>()
    service = new PlaylistsService(prisma, cache)
  })

  describe('like', () => {
    it('looks up only an active public playlist', async () => {
      prisma.playlist.findFirst.mockResolvedValue(null)

      await expect(service.like('user-1', 'playlist-1')).rejects.toThrow(NotFoundException)
      expect(prisma.playlist.findFirst).toHaveBeenCalledWith({
        where: { id: 'playlist-1', isPublic: true, deletedAt: null },
      })
      expect(prisma.userLikedPlaylist.create).not.toHaveBeenCalled()
    })

    it('keeps an existing like without counting another follower', async () => {
      const playlist = buildPlaylist({ followersCount: 3 })
      prisma.playlist.findFirst.mockResolvedValue(playlist)
      prisma.userLikedPlaylist.findUnique.mockResolvedValue({} as never)

      const result = await service.like('user-1', 'playlist-1')

      expect(result).toBe(playlist)
      expect(prisma.userLikedPlaylist.findUnique).toHaveBeenCalledWith({
        where: { userId_playlistId: { userId: 'user-1', playlistId: 'playlist-1' } },
      })
      expect(prisma.userLikedPlaylist.create).not.toHaveBeenCalled()
      expect(prisma.playlist.update).not.toHaveBeenCalled()
    })

    it('maps a record vanishing mid-transaction to 404', async () => {
      prisma.$transaction.mockRejectedValue(recordNotFound() as never)

      await expect(service.like('user-1', 'playlist-1')).rejects.toThrow(NotFoundException)
    })

    it('rethrows an unexpected failure unchanged', async () => {
      const failure = new Error('database down')
      prisma.$transaction.mockRejectedValue(failure as never)

      await expect(service.like('user-1', 'playlist-1')).rejects.toBe(failure)
    })
  })

  describe('unlike', () => {
    it('looks up an active playlist whatever its visibility', async () => {
      prisma.playlist.findFirst.mockResolvedValue(null)

      await expect(service.unlike('user-1', 'playlist-1')).rejects.toThrow(NotFoundException)
      expect(prisma.playlist.findFirst).toHaveBeenCalledWith({
        where: { id: 'playlist-1', deletedAt: null },
      })
      expect(prisma.userLikedPlaylist.deleteMany).not.toHaveBeenCalled()
    })

    it('leaves the follower count alone when there was no like', async () => {
      const playlist = buildPlaylist({ followersCount: 3 })
      prisma.playlist.findFirst.mockResolvedValue(playlist)
      prisma.userLikedPlaylist.deleteMany.mockResolvedValue({ count: 0 })

      const result = await service.unlike('user-1', 'playlist-1')

      expect(result).toBe(playlist)
      expect(prisma.playlist.update).not.toHaveBeenCalled()
    })

    it('never takes the follower count below zero', async () => {
      const playlist = buildPlaylist({ followersCount: 0 })
      prisma.playlist.findFirst.mockResolvedValue(playlist)
      prisma.userLikedPlaylist.deleteMany.mockResolvedValue({ count: 1 })
      prisma.playlist.update.mockResolvedValue(playlist)

      await service.unlike('user-1', 'playlist-1')

      expect(prisma.playlist.update).toHaveBeenCalledWith({
        where: { id: 'playlist-1' },
        data: { followersCount: { decrement: 0 } },
      })
      expect(cache.invalidate).toHaveBeenCalled()
    })

    it('maps a record vanishing mid-transaction to 404', async () => {
      prisma.$transaction.mockRejectedValue(recordNotFound() as never)

      await expect(service.unlike('user-1', 'playlist-1')).rejects.toThrow(NotFoundException)
    })

    it('rethrows an unexpected failure unchanged', async () => {
      const failure = new Error('database down')
      prisma.$transaction.mockRejectedValue(failure as never)

      await expect(service.unlike('user-1', 'playlist-1')).rejects.toBe(failure)
    })
  })
})
