import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ArtistPromotionAccessService } from '@modules/artists/promotion-access'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { AdminArtistPromotionService } from './admin-artist-promotion.service'
import { ArtistAlreadyDeletedException, ArtistNotFoundException } from './errors'
import { ADMIN_ARTIST_SAFE_SELECT } from './orm'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'

describe('AdminArtistPromotionService', () => {
  let prisma: PrismaMock
  let access: { setEnabled: jest.Mock }
  let service: AdminArtistPromotionService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    access = { setEnabled: jest.fn(() => Promise.resolve(true)) }
    service = new AdminArtistPromotionService(
      prisma,
      access as unknown as ArtistPromotionAccessService,
    )
  })

  it('switches AI promotion on through the artists module and returns the updated artist', async () => {
    prisma.artist.findFirst.mockResolvedValue({ id: ARTIST, deletedAt: null } as never)
    prisma.artist.findFirstOrThrow.mockResolvedValue({
      id: ARTIST,
      promotionEnabled: true,
    } as never)

    await expect(service.setPromotion(ARTIST, { enabled: true })).resolves.toMatchObject({
      promotionEnabled: true,
    })
    expect(access.setEnabled).toHaveBeenCalledWith(ARTIST, true)
    expect(prisma.artist.findFirstOrThrow).toHaveBeenCalledWith({
      where: { id: ARTIST },
      select: ADMIN_ARTIST_SAFE_SELECT,
    })
  })

  it('answers 404 for an unknown artist and writes nothing', async () => {
    prisma.artist.findFirst.mockResolvedValue(null)
    await expect(service.setPromotion(ARTIST, { enabled: true })).rejects.toBeInstanceOf(
      ArtistNotFoundException,
    )
    expect(access.setEnabled).not.toHaveBeenCalled()
  })

  it('refuses a deactivated account, as verification does', async () => {
    prisma.artist.findFirst.mockResolvedValue({ id: ARTIST, deletedAt: new Date() } as never)
    await expect(service.setPromotion(ARTIST, { enabled: true })).rejects.toBeInstanceOf(
      ArtistAlreadyDeletedException,
    )
    expect(access.setEnabled).not.toHaveBeenCalled()
  })

  it('refuses when the account was deactivated between the check and the write', async () => {
    prisma.artist.findFirst.mockResolvedValue({ id: ARTIST, deletedAt: null } as never)
    access.setEnabled.mockImplementation(() => Promise.resolve(false))
    await expect(service.setPromotion(ARTIST, { enabled: false })).rejects.toBeInstanceOf(
      ArtistAlreadyDeletedException,
    )
  })
})
