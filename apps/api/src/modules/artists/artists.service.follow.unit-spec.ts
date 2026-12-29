import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildArtist } from './__tests__/fixtures/artists.fixtures'
import { makeArtistsCacheMock } from './__tests__/fixtures/artists.service.fixtures'
import { ArtistsService } from './artists.service'
import { PUBLIC_ARTIST_SELECT } from './orm'

const WITH_FOLLOWERS = { ...PUBLIC_ARTIST_SELECT, _count: { select: { followers: true } } }

describe('ArtistsService follows', () => {
  let service: ArtistsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new ArtistsService(prisma, makeArtistsCacheMock())
  })

  describe.each(['follow', 'unfollow'] as const)('%s', (method) => {
    it('rejects an unknown or deleted artist without touching follows', async () => {
      prisma.artist.findFirst.mockResolvedValue(null)

      await expect(service[method]('user-1', 'artist-1')).rejects.toBeInstanceOf(NotFoundException)
      expect(prisma.userFollowedArtist.upsert).not.toHaveBeenCalled()
      expect(prisma.userFollowedArtist.deleteMany).not.toHaveBeenCalled()
    })

    it('returns the artist with its follower count', async () => {
      const artist = buildArtist()
      prisma.artist.findFirst.mockResolvedValue({ id: 'artist-1' } as never)
      prisma.artist.findUniqueOrThrow.mockResolvedValue(artist)

      await expect(service[method]('user-1', 'artist-1')).resolves.toBe(artist)
      expect(prisma.artist.findUniqueOrThrow).toHaveBeenCalledWith({
        where: { id: 'artist-1' },
        select: WITH_FOLLOWERS,
      })
    })
  })

  it('follow records the follow once, keyed by user and artist', async () => {
    prisma.artist.findFirst.mockResolvedValue({ id: 'artist-1' } as never)

    await service.follow('user-1', 'artist-1')

    expect(prisma.userFollowedArtist.upsert).toHaveBeenCalledWith({
      where: { userId_artistId: { userId: 'user-1', artistId: 'artist-1' } },
      update: {},
      create: { userId: 'user-1', artistId: 'artist-1' },
    })
  })

  it('unfollow removes only this user follow of this artist', async () => {
    prisma.artist.findFirst.mockResolvedValue({ id: 'artist-1' } as never)

    await service.unfollow('user-1', 'artist-1')

    expect(prisma.userFollowedArtist.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', artistId: 'artist-1' },
    })
  })

  it('getFollowing pages the live artists a user follows, newest follow first', async () => {
    const artist = buildArtist()
    const followedAt = new Date('2026-05-01T00:00:00Z')
    prisma.$transaction.mockResolvedValue([[{ artist, createdAt: followedAt }], 7] as never)

    const result = await service.getFollowing('user-1', 2, 3)

    const where = { userId: 'user-1', artist: { deletedAt: null } }
    expect(prisma.userFollowedArtist.findMany).toHaveBeenCalledWith({
      where,
      include: { artist: { select: WITH_FOLLOWERS } },
      orderBy: { createdAt: 'desc' },
      skip: 3,
      take: 3,
    })
    expect(prisma.userFollowedArtist.count).toHaveBeenCalledWith({ where })
    expect(result).toEqual({ data: [{ ...artist, followedAt }], total: 7, page: 2, limit: 3 })
  })
})
