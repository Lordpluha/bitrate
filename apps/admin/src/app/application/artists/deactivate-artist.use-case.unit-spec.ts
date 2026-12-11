import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { ArtistRepository } from '@domain/artist'
import { ActionNotAllowedError } from '@domain/shared'
import { artist, StubArtistRepository } from '@testing/artist'
import { DeactivateArtistUseCase } from './deactivate-artist.use-case'

let artists: StubArtistRepository

function create(): DeactivateArtistUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ArtistRepository, useValue: artists }],
  })

  return TestBed.inject(DeactivateArtistUseCase)
}

describe('DeactivateArtistUseCase', () => {
  beforeEach(() => {
    artists = new StubArtistRepository()
    artists.deactivateMock.mockResolvedValue(undefined)
  })

  it('deactivates an active account', async () => {
    await create().execute({ artist: artist(), reason: 'rights claim' })

    expect(artists.deactivateMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      reason: 'rights claim',
    })
  })

  it('refuses an account that is already deactivated, without calling the API', async () => {
    const already = artist({ deactivatedAt: new Date('2026-09-10T08:00:00.000Z') })

    await expect(create().execute({ artist: already })).rejects.toThrow(ActionNotAllowedError)
    expect(artists.deactivateMock).not.toHaveBeenCalled()
  })
})
