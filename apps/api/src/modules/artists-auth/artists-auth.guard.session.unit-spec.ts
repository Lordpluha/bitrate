import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { buildArtist } from '@modules/artists/__tests__/fixtures/artists.fixtures'
import type { TokenService } from '@modules/tokens/token.service'
import type { Reflector } from '@nestjs/core'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { buildArtistSession } from './__tests__/fixtures/artists-auth.fixtures'
import { ArtistAuthGuard } from './artists-auth.guard'

const makeTokenServiceMock = () =>
  ({
    verifyToken: jest.fn(async () => ({ sub: 'artist-1', username: 'artist', type: 'artist' })),
    hashToken: jest.fn((raw: string) => `hash:${raw}`),
  }) as unknown as jest.Mocked<TokenService>

const accessReflector = () =>
  ({ getAllAndOverride: jest.fn().mockReturnValue('access') }) as unknown as Reflector

const contextFor = (request: Record<string, unknown>) => ({
  getHandler: () => ({}),
  getClass: () => ({}),
  switchToHttp: () => ({ getRequest: () => request }),
})

describe('ArtistAuthGuard session lookup', () => {
  let guard: ArtistAuthGuard

  beforeEach(() => {
    resetPrismaMock()
    guard = new ArtistAuthGuard(prismaMock, accessReflector(), makeTokenServiceMock())
    prismaMock.artist.findFirst.mockResolvedValue(buildArtist({ id: 'artist-1' }))
    prismaMock.artistSession.findFirst.mockResolvedValue(buildArtistSession())
  })

  it('looks for an unexpired session of the artist holding the presented token', async () => {
    const request = { cookies: { artist_access_token: 'at' } }

    await guard.canActivate(contextFor(request) as never)

    expect(prismaMock.artistSession.findFirst).toHaveBeenCalledWith({
      where: { access_token: 'hash:at', artistId: 'artist-1', expiresAt: { gt: expect.any(Date) } },
    })
  })

  it('accepts a tab bound to the signed-in artist', async () => {
    const request: Record<string, unknown> = {
      cookies: { artist_access_token: 'at' },
      headers: { 'x-artist-account': 'artist-1' },
    }

    await expect(guard.canActivate(contextFor(request) as never)).resolves.toBe(true)
    expect(request.artist).toEqual(expect.objectContaining({ id: 'artist-1' }))
  })
})
