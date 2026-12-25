import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ArtistsService } from '@modules/artists/artists.service'
import { NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { TastePickerService } from './taste-picker.service'

describe('TastePickerService', () => {
  let follow: jest.Mock<ArtistsService['follow']>
  let del: jest.Mock<CacheService['del']>
  let service: TastePickerService

  beforeEach(() => {
    resetPrismaMock()
    follow = jest.fn<ArtistsService['follow']>().mockResolvedValue({} as never)
    del = jest.fn<CacheService['del']>().mockResolvedValue(undefined)
    service = new TastePickerService(
      prismaMock,
      { follow } as unknown as ArtistsService,
      { del } as unknown as CacheService,
    )
    prismaMock.$transaction.mockResolvedValue([] as never)
  })

  describe('save', () => {
    it('rejects an unknown genre before following anyone', async () => {
      prismaMock.genre.count.mockResolvedValue(1)

      await expect(
        service.save('user-1', { genreIds: ['g1', 'missing'], artistIds: ['a1'] }),
      ).rejects.toThrow(NotFoundException)
      expect(follow).not.toHaveBeenCalled()
      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    })

    it('follows each picked artist once and replaces the picked genres', async () => {
      prismaMock.genre.count.mockResolvedValue(1)

      await service.save('user-1', { genreIds: ['g1', 'g1'], artistIds: ['a1', 'a2', 'a1'] })

      expect(follow.mock.calls).toEqual([
        ['user-1', 'a1'],
        ['user-1', 'a2'],
      ])
      expect(prismaMock.tasteGenre.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', genreId: { notIn: ['g1'] } },
      })
      expect(prismaMock.tasteGenre.createMany).toHaveBeenCalledWith({
        data: [{ userId: 'user-1', genreId: 'g1' }],
        skipDuplicates: true,
      })
      expect(prismaMock.tasteOnboarding.upsert).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        create: { userId: 'user-1', status: 'DONE' },
        update: { status: 'DONE' },
      })
    })

    it('drops the cached feed so recommendations use the picks at once', async () => {
      prismaMock.genre.count.mockResolvedValue(0)

      await service.save('user-1', { genreIds: [], artistIds: [] })

      expect(del.mock.calls.map(([, key]) => key)).toEqual([
        'co-listening:user-1:20',
        'feed:co-listening:user-1:clean',
        'feed:co-listening:user-1:all',
      ])
    })
  })

  it('skipping keeps a picker that was already saved', async () => {
    await service.skip('user-1')

    expect(prismaMock.tasteOnboarding.upsert).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      create: { userId: 'user-1', status: 'SKIPPED' },
      update: {},
    })
  })

  describe('options', () => {
    beforeEach(() => {
      prismaMock.tasteOnboarding.findUnique.mockResolvedValue(null)
      prismaMock.tasteGenre.findMany.mockResolvedValue([{ genreId: 'g1' }] as never)
      prismaMock.userFollowedArtist.findMany.mockResolvedValue([{ artistId: 'a1' }] as never)
      prismaMock.genre.findMany.mockResolvedValue([])
      prismaMock.artist.findMany.mockResolvedValue([])
    })

    it('is pending for a listener who has not seen it, with their earlier choices', async () => {
      const options = await service.options('user-1', [])

      expect(options).toEqual(
        expect.objectContaining({
          status: 'PENDING',
          pickedGenreIds: ['g1'],
          followedArtistIds: ['a1'],
        }),
      )
      expect(prismaMock.artist.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { deletedAt: null } }),
      )
    })

    it('offers artists from the chosen genres', async () => {
      prismaMock.tasteOnboarding.findUnique.mockResolvedValue({ status: 'SKIPPED' } as never)

      const options = await service.options('user-1', ['rock'])

      expect(options.status).toBe('SKIPPED')
      expect(prismaMock.artist.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { deletedAt: null, genres: { some: { genre: { slug: { in: ['rock'] } } } } },
        }),
      )
    })
  })
})
