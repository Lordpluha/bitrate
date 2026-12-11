import type { ArtistEntity } from '@modules/artists/entities'
import { ArtistAuth } from '@modules/artists-auth/artists-auth.guard'
import { CurrentArtist } from '@modules/artists-auth/decorators/current-artist.decorator'
import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Put,
  Req,
  Res,
  UseInterceptors,
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import type { Request, Response } from 'express'
import { ZodValidationPipe } from 'nestjs-zod'
import { ArtistNotificationsService } from './artist-notifications.service'
import {
  GetNotificationPreferencesSwagger,
  ListArtistNotificationsSwagger,
  MarkArtistNotificationsSeenSwagger,
  StreamArtistNotificationsSwagger,
  UpdateNotificationPreferencesSwagger,
} from './decorators'
import {
  type UpdateNotificationPreferencesDto,
  UpdateNotificationPreferencesSchema,
} from './dtos/notification-preferences.dto'
import { ArtistFeedStreamService } from './live/artist-feed-stream.service'
import { SignalArtistFeedInterceptor } from './live/signal-artist-feed.interceptor'

@ApiTags('Releases')
@UseInterceptors(SignalArtistFeedInterceptor)
@Controller({ path: 'artists/me/notifications', version: '1' })
export class ArtistNotificationsController {
  constructor(
    private readonly notifications: ArtistNotificationsService,
    private readonly streams: ArtistFeedStreamService,
  ) {}

  @ListArtistNotificationsSwagger()
  @ArtistAuth()
  @Header('Cache-Control', 'private, no-store')
  @Get()
  list(@CurrentArtist() artist: ArtistEntity) {
    return this.notifications.list(artist.id)
  }

  @StreamArtistNotificationsSwagger()
  @ArtistAuth()
  @Get('stream')
  stream(@CurrentArtist() artist: ArtistEntity, @Req() req: Request, @Res() res: Response) {
    return this.streams.serve(artist.id, req, res)
  }

  @MarkArtistNotificationsSeenSwagger()
  @ArtistAuth()
  @Header('Cache-Control', 'private, no-store')
  @HttpCode(200)
  @Post('seen')
  markSeen(@CurrentArtist() artist: ArtistEntity) {
    return this.notifications.markSeen(artist.id)
  }

  @GetNotificationPreferencesSwagger()
  @ArtistAuth()
  @Header('Cache-Control', 'private, no-store')
  @Get('preferences')
  preferences(@CurrentArtist() artist: ArtistEntity) {
    return this.notifications.preferences(artist.id)
  }

  @UpdateNotificationPreferencesSwagger()
  @ArtistAuth()
  @Header('Cache-Control', 'private, no-store')
  @Put('preferences')
  updatePreferences(
    @CurrentArtist() artist: ArtistEntity,
    @Body(new ZodValidationPipe(UpdateNotificationPreferencesSchema))
    input: UpdateNotificationPreferencesDto,
  ) {
    return this.notifications.updatePreferences(artist.id, input)
  }
}
