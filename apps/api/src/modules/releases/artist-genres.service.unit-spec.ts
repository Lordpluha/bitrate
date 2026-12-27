import { beforeEach, describe, expect, it } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistGenresService } from './artist-genres.service'
import { GENRE_OPTION_SELECT } from './orm'

describe('ArtistGenresService.list', () => {
  let service: ArtistGenresService

  beforeEach(() => {
    resetPrismaMock()
    service = new ArtistGenresService(prismaMock)
  })

  it('returns the genre options alphabetically by name', async () => {
    const genres = [{ id: 'g1', name: 'Ambient' }]
    prismaMock.genre.findMany.mockResolvedValue(genres as never)

    await expect(service.list()).resolves.toBe(genres)
    expect(prismaMock.genre.findMany).toHaveBeenCalledWith({
      select: GENRE_OPTION_SELECT,
      orderBy: { name: 'asc' },
    })
  })
})
