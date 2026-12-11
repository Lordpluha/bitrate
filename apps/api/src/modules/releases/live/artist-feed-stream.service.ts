import { REALTIME_CHANNELS, RealtimeHub, serveChannelStream, sseFrame } from '@infra/realtime'
import { Injectable } from '@nestjs/common'
import type { Request, Response } from 'express'
import { ArtistNotificationsService } from '../artist-notifications.service'

/**
 * An artist's notification centre as Server-Sent Events: one `feed` event on connect and
 * again after every change, each the same body `GET /artists/me/notifications` returns. A
 * burst of changes is rebuilt once.
 */
@Injectable()
export class ArtistFeedStreamService {
  constructor(
    private readonly notifications: ArtistNotificationsService,
    private readonly hub: RealtimeHub,
  ) {}

  serve(artistId: string, req: Request, res: Response): Promise<void> {
    const feed = async () => sseFrame('feed', await this.notifications.list(artistId))
    return serveChannelStream(this.hub, req, res, {
      channel: REALTIME_CHANNELS.artistFeed(artistId),
      open: feed,
      frame: feed,
      coalesce: true,
    })
  }
}
