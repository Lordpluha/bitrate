import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { PUBLIC_ARTIST_SELECT } from '@modules/artists/orm'
import type { CoListeningEngine } from '@modules/recommendations/serving/co-listening-engine.service'
import type { NotInterestedService } from '@modules/recommendations/taste/not-interested.service'
import { NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { DiscoveryService } from './discovery.service'
import type { PersonalTopService } from './personal-top.service'

describe('DiscoveryService related artists', () => {
  let service: DiscoveryService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new DiscoveryService(
      prisma,
      mockDeep<CacheService>(),
      mockDeep<PersonalTopService>(),
      mockDeep<NotInterestedService>(),
      /* co-listening off: neighbours come from shared genres only */
      { enabled: false, closestArtistIds: jest.fn() } as unknown as CoListeningEngine,
    )
  })

  it('reads the genres of the live artist only', async () => {
    prisma.artist.findFirst.mockResolvedValue({ genres: [] } as never)
    prisma.artist.findMany.mockResolvedValue([])

    await service.getRelatedArtists('artist-1')

    expect(prisma.artist.findFirst).toHaveBeenCalledWith({
      where: { id: 'artist-1', deletedAt: null },
      select: { genres: { select: { genreId: true } } },
    })
  })

  it('finds other live artists sharing a genre, most listened first', async () => {
    const related = [{ id: 'artist-2' }]
    prisma.artist.findFirst.mockResolvedValue({
      genres: [{ genreId: 'genre-1' }, { genreId: 'genre-2' }],
    } as never)
    prisma.artist.findMany.mockResolvedValue(related as never)

    const result = await service.getRelatedArtists('artist-1', 5)

    expect(result).toEqual(related)
    expect(prisma.artist.findMany).toHaveBeenCalledWith({
      where: {
        id: { notIn: ['artist-1'] },
        deletedAt: null,
        genres: { some: { genreId: { in: ['genre-1', 'genre-2'] } } },
      },
      orderBy: [{ monthlyListeners: 'desc' }, { verified: 'desc' }],
      take: 5,
      select: {
        ...PUBLIC_ARTIST_SELECT,
        genres: { include: { genre: true } },
      },
    })
  })

  it('does not filter by genre when the artist has none', async () => {
    prisma.artist.findFirst.mockResolvedValue({ genres: [] } as never)
    prisma.artist.findMany.mockResolvedValue([])

    await service.getRelatedArtists('artist-1')

    expect(prisma.artist.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { notIn: ['artist-1'] }, deletedAt: null },
        take: 12,
      }),
    )
  })

  it('rejects an unknown or deleted artist with NotFound', async () => {
    prisma.artist.findFirst.mockResolvedValue(null)

    await expect(service.getRelatedArtists('missing')).rejects.toBeInstanceOf(NotFoundException)
    expect(prisma.artist.findMany).not.toHaveBeenCalled()
  })
})
