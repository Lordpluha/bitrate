import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { resetPrismaMock } from '@test/mocks'
import {
  makeProfileService,
  type ProfileServiceHarness,
  profileRecord,
} from './__tests__/fixtures/artist-profile.service.fixtures'

describe('ArtistProfileService.read', () => {
  let h: ProfileServiceHarness

  beforeEach(() => {
    resetPrismaMock()
    h = makeProfileService()
  })

  it('reads only the live artist by id', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(profileRecord() as never)

    await h.service.read('artist-1')

    expect(h.prisma.artist.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'artist-1', deletedAt: null } }),
    )
  })

  it('reports a missing artist as not found', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(null)

    await expect(h.service.read('artist-1')).rejects.toBeInstanceOf(NotFoundException)
  })

  it('marks a verified email and hides the raw timestamp', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(profileRecord() as never)

    const profile = await h.service.read('artist-1')

    expect(profile.emailVerified).toBe(true)
    expect(profile).not.toHaveProperty('emailVerifiedAt')
  })

  it('marks an unverified email', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(profileRecord({ emailVerifiedAt: null }) as never)

    await expect(h.service.read('artist-1')).resolves.toMatchObject({ emailVerified: false })
  })

  it('returns only the social links that are set', async () => {
    h.prisma.artist.findFirst.mockResolvedValue(
      profileRecord({
        socials: { website: 'https://artist.example', instagram: null, x: 'https://x.com/a' },
      }) as never,
    )

    const profile = await h.service.read('artist-1')

    expect(profile.socials).toEqual({ website: 'https://artist.example', x: 'https://x.com/a' })
  })

  it('returns no links when none are stored or the stored value is malformed', async () => {
    h.prisma.artist.findFirst
      .mockResolvedValueOnce(profileRecord({ socials: null }) as never)
      .mockResolvedValueOnce(profileRecord({ socials: { website: 'http://insecure' } }) as never)

    await expect(h.service.read('artist-1')).resolves.toMatchObject({ socials: {} })
    await expect(h.service.read('artist-1')).resolves.toMatchObject({ socials: {} })
  })
})
