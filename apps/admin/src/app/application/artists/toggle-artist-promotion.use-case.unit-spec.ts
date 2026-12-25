import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { ArtistRepository } from '@domain/artist'
import { ActionNotAllowedError } from '@domain/shared'
import { artist, StubArtistRepository } from '@testing/artist'
import { ToggleArtistPromotionUseCase } from './toggle-artist-promotion.use-case'

let artists: StubArtistRepository

function create(): ToggleArtistPromotionUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ArtistRepository, useValue: artists }],
  })
  return TestBed.inject(ToggleArtistPromotionUseCase)
}

describe('ToggleArtistPromotionUseCase', () => {
  beforeEach(() => {
    artists = new StubArtistRepository()
    artists.setPromotionMock.mockImplementation((input) =>
      Promise.resolve(artist({ promotionEnabled: input.enabled })),
    )
  })

  it.each([
    [false, true],
    [true, false],
  ])('turns AI promotion from %s to %s', async (current, next) => {
    const updated = await create().execute(artist({ promotionEnabled: current }))

    expect(artists.setPromotionMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      enabled: next,
    })
    expect(updated.promotionEnabled).toBe(next)
  })

  it('refuses a deactivated account before calling the API', () => {
    expect(() => create().execute(artist({ deactivatedAt: new Date() }))).toThrow(
      ActionNotAllowedError,
    )
    expect(artists.setPromotionMock).not.toHaveBeenCalled()
  })
})
