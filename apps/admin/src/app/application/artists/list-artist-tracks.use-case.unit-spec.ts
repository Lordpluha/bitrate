import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Page } from '@domain/shared'
import { type ArtistTrack, ArtistRepository } from '@domain/artist'
import { StubArtistRepository } from '@testing/artist'
import { ListArtistTracksUseCase } from './list-artist-tracks.use-case'

let artists: StubArtistRepository

function page(): Page<ArtistTrack> {
  return {
    items: [
      {
        id: 'a1b2c3d4-4f89-41d3-9a0c-0305e82c3301',
        title: 'Test Track',
        coverUrl: null,
        processingStatus: 'READY',
        playCount: 12,
        takenDownAt: null,
        createdAt: new Date('2026-09-01T00:00:00.000Z'),
      },
    ],
    total: 1,
    page: 1,
    limit: 10,
  }
}

function create(): ListArtistTracksUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ArtistRepository, useValue: artists }],
  })

  return TestBed.inject(ListArtistTracksUseCase)
}

describe('ListArtistTracksUseCase', () => {
  beforeEach(() => {
    artists = new StubArtistRepository()
  })

  it('passes the artist id and page through to the repository', async () => {
    const result = page()
    artists.listTracksMock.mockResolvedValue(result)

    const response = await create().execute({
      artistId: 'a1b2c3d4-4f89-41d3-9a0c-0305e82c3301',
      page: 2,
    })

    expect(artists.listTracksMock).toHaveBeenCalledWith('a1b2c3d4-4f89-41d3-9a0c-0305e82c3301', 2)
    expect(response).toBe(result)
  })

  it('propagates a repository rejection instead of swallowing it', async () => {
    artists.listTracksMock.mockRejectedValue(new Error('network down'))

    await expect(create().execute({ artistId: 'id', page: 1 })).rejects.toThrow('network down')
  })
})
