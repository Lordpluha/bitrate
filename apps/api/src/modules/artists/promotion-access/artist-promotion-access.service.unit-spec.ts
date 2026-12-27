import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistPromotionAccessService } from './artist-promotion-access.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'

describe('ArtistPromotionAccessService', () => {
  let prisma: PrismaMock
  let service: ArtistPromotionAccessService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new ArtistPromotionAccessService(prisma)
  })

  it.each([true, false])('sets the AI promotion flag to %s on a live account', async (enabled) => {
    prisma.artist.updateMany.mockResolvedValue({ count: 1 })
    await expect(service.setEnabled(ARTIST, enabled)).resolves.toBe(true)
    expect(prisma.artist.updateMany).toHaveBeenCalledWith({
      where: { id: ARTIST, deletedAt: null },
      data: { promotionEnabled: enabled },
    })
  })

  it('reports false when no live account matched', async () => {
    prisma.artist.updateMany.mockResolvedValue({ count: 0 })
    await expect(service.setEnabled(ARTIST, true)).resolves.toBe(false)
  })
})
