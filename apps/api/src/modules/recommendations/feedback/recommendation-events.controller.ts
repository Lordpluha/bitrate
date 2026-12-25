import type { UserEntity } from '@modules/users/entities'
import { CurrentUser } from '@modules/users-auth/decorators/current-user.decorator'
import { UserAuth } from '@modules/users-auth/users-auth.guard'
import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ZodValidationPipe } from 'nestjs-zod'
import { RecordRecommendationEventsSwagger } from './decorators/record-recommendation-events.decorator'
import {
  type RecordRecommendationEventsDto,
  RecordRecommendationEventsSchema,
} from './dtos/record-recommendation-events.dto'
import { RecommendationEventsService } from './recommendation-events.service'

/** Impressions and actions on recommended tracks (docs/specs/recommendations.md, AC-12). */
@ApiTags('Recommendations')
@UserAuth()
@Controller({ path: 'me/recommendation-events', version: '1' })
export class RecommendationEventsController {
  constructor(private readonly events: RecommendationEventsService) {}

  @RecordRecommendationEventsSwagger()
  @HttpCode(200)
  @Post('')
  record(
    @CurrentUser() user: UserEntity,
    @Body(new ZodValidationPipe(RecordRecommendationEventsSchema))
    dto: RecordRecommendationEventsDto,
  ) {
    return this.events.record(user.id, dto.events)
  }
}
