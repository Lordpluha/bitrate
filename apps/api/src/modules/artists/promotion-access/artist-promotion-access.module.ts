import { PrismaModule } from '@infra/prisma/prisma.module'
import { Module } from '@nestjs/common'
import { ArtistPromotionAccessService } from './artist-promotion-access.service'

/**
 * The AI promotion switch alone, without the public artist routes, so the operator process can
 * import it.
 */
@Module({
  imports: [PrismaModule],
  providers: [ArtistPromotionAccessService],
  exports: [ArtistPromotionAccessService],
})
export class ArtistPromotionAccessModule {}
