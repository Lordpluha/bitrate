import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Artist, ArtistRepository, type SetArtistPromotionInput } from '@domain/artist'
import { ActionNotAllowedError } from '@domain/shared'
import { ToggleArtistPromotionUseCase } from './toggle-artist-promotion.use-case'

const setPromotion = vi.fn<(input: SetArtistPromotionInput) => Promise<Artist>>()

class StubArtistRepository extends ArtistRepository {
  override list(): Promise<never> {
    throw new Error('not used')
  }

  override getById(): Promise<never> {
    throw new Error('not used')
  }

  override setVerification(): Promise<never> {
    throw new Error('not used')
  }

  override setPromotion(input: SetArtistPromotionInput): Promise<Artist> {
    return setPromotion(input)
  }

  override deactivate(): Promise<never> {
    throw new Error('not used')
  }

  override restore(): Promise<never> {
    throw new Error('not used')
  }

  override revokeSessions(): Promise<never> {
    throw new Error('not used')
  }

  override listTracks(): Promise<never> {
    throw new Error('not used')
  }

  override listAlbums(): Promise<never> {
    throw new Error('not used')
  }
}

function artist(overrides: Partial<Artist> = {}): Artist {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    username: 'dj-test',
    email: 'dj@example.com',
    verified: false,
    promotionEnabled: false,
    monthlyListeners: 0,
    country: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    deactivatedAt: null,
    ...overrides,
  }
}

function create(): ToggleArtistPromotionUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ArtistRepository, useClass: StubArtistRepository }],
  })
  return TestBed.inject(ToggleArtistPromotionUseCase)
}

describe('ToggleArtistPromotionUseCase', () => {
  beforeEach(() => {
    setPromotion.mockReset()
    setPromotion.mockImplementation((input) =>
      Promise.resolve(artist({ promotionEnabled: input.enabled })),
    )
  })

  it.each([
    [false, true],
    [true, false],
  ])('turns AI promotion from %s to %s', async (current, next) => {
    const updated = await create().execute(artist({ promotionEnabled: current }))

    expect(setPromotion).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      enabled: next,
    })
    expect(updated.promotionEnabled).toBe(next)
  })

  it('refuses a deactivated account before calling the API', () => {
    expect(() => create().execute(artist({ deactivatedAt: new Date() }))).toThrow(
      ActionNotAllowedError,
    )
    expect(setPromotion).not.toHaveBeenCalled()
  })
})
