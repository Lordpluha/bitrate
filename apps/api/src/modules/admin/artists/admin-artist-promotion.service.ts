import { PrismaService } from '@infra/prisma/prisma.service'
import { ArtistPromotionAccessService } from '@modules/artists/promotion-access'
import { Injectable } from '@nestjs/common'
import type { UpdateArtistPromotionDto } from './dtos'
import { ArtistAlreadyDeletedException, ArtistNotFoundException } from './errors'
import { ADMIN_ARTIST_SAFE_SELECT } from './orm'

/**
 * Turns AI promotion on or off for one artist (spec ai-artist-promotion, rollout step 10). The
 * write goes through the artists module, which owns the table; the audit interceptor records it.
 */
@Injectable()
export class AdminArtistPromotionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ArtistPromotionAccessService,
  ) {}

  async setPromotion(id: string, dto: UpdateArtistPromotionDto) {
    const existing = await this.prisma.artist.findFirst({
      where: { id },
      select: { id: true, deletedAt: true },
    })
    if (!existing) throw new ArtistNotFoundException(id)
    if (existing.deletedAt) throw new ArtistAlreadyDeletedException(id)

    // The write itself skips deactivated accounts, so a take-down in between still wins.
    const changed = await this.access.setEnabled(id, dto.enabled)
    if (!changed) throw new ArtistAlreadyDeletedException(id)

    return this.prisma.artist.findFirstOrThrow({ where: { id }, select: ADMIN_ARTIST_SAFE_SELECT })
  }
}
