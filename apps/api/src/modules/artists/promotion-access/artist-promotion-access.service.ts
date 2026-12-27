import { PrismaService } from '@infra/prisma/prisma.service'
import { Injectable } from '@nestjs/common'

/**
 * Writes `Artist.promotionEnabled`, the per-artist switch of AI promotion (spec rollout,
 * step 10). The artists module owns the table, so operators reach it through this service.
 */
@Injectable()
export class ArtistPromotionAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /** @returns False when no live (not deactivated) account has this id. */
  async setEnabled(artistId: string, enabled: boolean): Promise<boolean> {
    const { count } = await this.prisma.artist.updateMany({
      where: { id: artistId, deletedAt: null },
      data: { promotionEnabled: enabled },
    })
    return count > 0
  }
}
