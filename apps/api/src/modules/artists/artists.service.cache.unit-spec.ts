import { NS } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it, type jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildArtist } from './__tests__/fixtures/artists.fixtures'
import { makeArtistsCacheMock } from './__tests__/fixtures/artists.service.fixtures'
import { ArtistsService } from './artists.service'

describe('ArtistsService caching', () => {
  let service: ArtistsService
  let prisma: PrismaMock
  let cache: jest.Mocked<CacheService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    cache = makeArtistsCacheMock()
    service = new ArtistsService(prisma, cache)
  })

  it('register drops cached artist lists and search results', async () => {
    prisma.artist.create.mockResolvedValue(buildArtist())

    await service.register({ email: 'a@b.c', password: 'pw', username: 'artist' })

    expect(cache.invalidate).toHaveBeenCalledWith(NS.ARTISTS)
    expect(cache.invalidate).toHaveBeenCalledWith(NS.SEARCH)
  })

  it('requestDelete drops cached artist lists and search results', async () => {
    prisma.$transaction.mockResolvedValue([buildArtist(), { count: 0 }] as never)

    await service.requestDelete('artist-1')

    expect(cache.invalidate).toHaveBeenCalledWith(NS.ARTISTS)
    expect(cache.invalidate).toHaveBeenCalledWith(NS.SEARCH)
  })

  it('findAll keys the cache by page, limit and username', async () => {
    prisma.$transaction.mockResolvedValue([[], 0] as never)

    await service.findAll({ page: 2, limit: 5, username: 'art' })
    await service.findAll({})

    const keys = cache.wrap.mock.calls.map(([, key]) => key)
    expect(keys).toEqual(['public:v2:list:2:5:art', 'public:v2:list:1:10:'])
  })

  it('findAll counts only the artists the list shows', async () => {
    prisma.$transaction.mockResolvedValue([[], 0] as never)

    await service.findAll({ username: 'art' })

    expect(prisma.artist.count).toHaveBeenCalledWith({
      where: { deletedAt: null, username: { contains: 'art', mode: 'insensitive' } },
    })
  })
})
