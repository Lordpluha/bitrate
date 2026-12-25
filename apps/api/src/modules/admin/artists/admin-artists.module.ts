import { PrismaModule } from '@infra/prisma/prisma.module'
import { AdminAuthModule } from '@modules/admin-auth'
import { ArtistPromotionAccessModule } from '@modules/artists/promotion-access'
import { Module } from '@nestjs/common'
import { AdminArtistPromotionService } from './admin-artist-promotion.service'
import { AdminArtistsController } from './admin-artists.controller'
import { AdminArtistsService } from './admin-artists.service'

@Module({
  imports: [PrismaModule, AdminAuthModule, ArtistPromotionAccessModule],
  controllers: [AdminArtistsController],
  providers: [AdminArtistsService, AdminArtistPromotionService],
})
export class AdminArtistsModule {}
