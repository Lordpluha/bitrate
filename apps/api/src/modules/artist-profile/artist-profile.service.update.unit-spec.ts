import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { resetPrismaMock } from '@test/mocks'
import {
  makeProfileService,
  type ProfileServiceHarness,
  profileRecord,
  version,
} from './__tests__/fixtures/artist-profile.service.fixtures'
import { ARTIST_PROFILE_ERRORS } from './artist-profile.errors'

const expectedUpdatedAt = version.toISOString()

describe('ArtistProfileService.update', () => {
  let h: ProfileServiceHarness

  beforeEach(() => {
    resetPrismaMock()
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-10-29T12:00:00.000Z'))
    h = makeProfileService()
    h.prisma.artist.findFirst.mockResolvedValue(
      profileRecord({
        socials: { website: 'https://old.example', youtube: 'https://youtube.com/a' },
      }) as never,
    )
    h.prisma.artist.updateManyAndReturn.mockResolvedValue([profileRecord()] as never)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const lastWrite = () => h.prisma.artist.updateManyAndReturn.mock.calls.at(-1)?.[0]

  it('writes every given field, merging links with the stored ones', async () => {
    await h.service.update('artist-1', {
      username: 'renamed',
      bio: null,
      country: 'PL',
      socials: { website: null, x: 'https://x.com/a' },
      expectedUpdatedAt,
    })

    expect(lastWrite()).toMatchObject({
      where: { id: 'artist-1', deletedAt: null, updatedAt: version },
      data: {
        username: 'renamed',
        bio: null,
        country: 'PL',
        updatedAt: new Date('2026-10-29T12:00:00.000Z'),
      },
    })
    expect(lastWrite()?.data.socials).toStrictEqual({
      youtube: 'https://youtube.com/a',
      x: 'https://x.com/a',
    })
  })

  it('writes only the version when no field is given', async () => {
    await h.service.update('artist-1', { expectedUpdatedAt })

    expect(lastWrite()?.data).toStrictEqual({ updatedAt: new Date('2026-10-29T12:00:00.000Z') })
  })

  it('moves the version past the expected one when the clock lags behind it', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-10-29T09:00:00.000Z'))

    await h.service.update('artist-1', { bio: 'Hi', expectedUpdatedAt })

    expect(lastWrite()?.data).toStrictEqual({
      bio: 'Hi',
      updatedAt: new Date(version.getTime() + 1),
    })
  })

  it('returns the written profile and refreshes the public caches', async () => {
    h.prisma.artist.updateManyAndReturn.mockResolvedValue([
      profileRecord({ username: 'renamed' }),
    ] as never)

    await expect(
      h.service.update('artist-1', { username: 'renamed', expectedUpdatedAt }),
    ).resolves.toMatchObject({ username: 'renamed', emailVerified: true })
    expect(h.cache.invalidate).toHaveBeenCalledWith('artists')
    expect(h.cache.invalidate).toHaveBeenCalledWith('search')
  })

  it('reports a taken username as a conflict', async () => {
    h.prisma.artist.updateManyAndReturn.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'test' }),
    )

    const result = h.service.update('artist-1', { username: 'taken', expectedUpdatedAt })

    await expect(result).rejects.toBeInstanceOf(ConflictException)
    await expect(result).rejects.toThrow(ARTIST_PROFILE_ERRORS.USERNAME_TAKEN)
  })

  it('passes other write failures through unchanged', async () => {
    const failure = new Error('database down')
    h.prisma.artist.updateManyAndReturn.mockRejectedValue(failure)

    await expect(h.service.update('artist-1', { expectedUpdatedAt })).rejects.toBe(failure)
  })

  it('reports a stale version as a conflict when the artist still exists', async () => {
    h.prisma.artist.updateManyAndReturn.mockResolvedValue([] as never)

    const result = h.service.update('artist-1', { bio: 'Hi', expectedUpdatedAt })

    await expect(result).rejects.toBeInstanceOf(ConflictException)
    await expect(result).rejects.toThrow(ARTIST_PROFILE_ERRORS.CHANGED)
    expect(h.cache.invalidate).not.toHaveBeenCalled()
  })

  it('reports an artist deleted before the write as not found', async () => {
    h.prisma.artist.findFirst
      .mockResolvedValueOnce(profileRecord() as never)
      .mockResolvedValueOnce(null)
    h.prisma.artist.updateManyAndReturn.mockResolvedValue([] as never)

    await expect(
      h.service.update('artist-1', { bio: 'Hi', expectedUpdatedAt }),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
