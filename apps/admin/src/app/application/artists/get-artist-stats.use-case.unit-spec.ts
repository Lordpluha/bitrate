import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { ArtistRepository } from '@domain/artist'
import { StubArtistRepository } from '@testing/artist'
import { GetArtistStatsUseCase } from './get-artist-stats.use-case'

let artists: StubArtistRepository

function create(): GetArtistStatsUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ArtistRepository, useValue: artists }],
  })
  return TestBed.inject(GetArtistStatsUseCase)
}

describe('GetArtistStatsUseCase', () => {
  beforeEach(() => {
    artists = new StubArtistRepository()
  })

  it('counts active artists, how many are verified or waiting, and the deactivated', async () => {
    artists.listMock.mockImplementation(({ filter }) => {
      const total =
        filter.status === 'deactivated'
          ? 12
          : filter.verified === true
            ? 1904
            : filter.verified === false
              ? 38
              : 2316
      return Promise.resolve({ items: [], total, page: 1, limit: 1 })
    })

    expect(await create().execute()).toEqual({
      live: 2316,
      takenDown: 12,
      verified: 1904,
      unverified: 38,
    })
    expect(artists.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: { status: 'active', verified: false },
    })
  })

  it('fails when any count fails', async () => {
    artists.listMock.mockImplementation(({ filter }) =>
      filter.verified === true
        ? Promise.reject(new Error('down'))
        : Promise.resolve({ items: [], total: 1, page: 1, limit: 1 }),
    )

    await expect(create().execute()).rejects.toThrow('down')
  })
})
