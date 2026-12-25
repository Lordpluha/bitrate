import type { UserEntity } from '@modules/users/entities'
import { CurrentUser } from '@modules/users-auth/decorators/current-user.decorator'
import { OptionalUserAuth } from '@modules/users-auth/users-auth.guard'
import { Controller, Get, Param, ParseIntPipe, ParseUUIDPipe, Query } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { clampLimit } from './clamp-limit'
import { GetRadioSwagger, GetSimilarTracksSwagger } from './decorators'
import { TrackRecommendationsService } from './track-recommendations.service'

/** Track-seeded recommendations (docs/specs/recommendations.md, stage 2). */
@ApiTags('Recommendations')
@OptionalUserAuth()
@Controller({ path: 'recommendations/tracks/:trackId', version: '1' })
export class RecommendationsController {
  constructor(private readonly recommendations: TrackRecommendationsService) {}

  @GetSimilarTracksSwagger()
  @Get('similar')
  similar(
    @CurrentUser() user: UserEntity | undefined,
    @Param('trackId', ParseUUIDPipe) trackId: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.recommendations.similarTo(trackId, user?.id, clampLimit(limit, 20, 50))
  }

  @GetRadioSwagger()
  @Get('radio')
  radio(
    @CurrentUser() user: UserEntity | undefined,
    @Param('trackId', ParseUUIDPipe) trackId: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.recommendations.radio(trackId, user?.id, clampLimit(limit, 50, 100))
  }
}
