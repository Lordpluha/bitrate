import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import type { Request } from 'express'
import type { Observable } from 'rxjs'
// biome-ignore lint/style/useImportType: Nest needs this class in emitted constructor metadata.
import { ArtistFeedSignal } from './artist-feed.signal'
import { signalAfterWrite } from './signal-after-write'

type ArtistRequest = Request & { artist?: { id: string } }

/**
 * On the artist workspace's controllers: every successful write by the signed-in artist may
 * change their notification feed, so their other open tabs rebuild it.
 */
@Injectable()
export class SignalArtistFeedInterceptor implements NestInterceptor {
  constructor(private readonly signal: ArtistFeedSignal) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<ArtistRequest>()
    const artistId = request.artist?.id
    if (!artistId) return next.handle()
    return signalAfterWrite(request.method, next, () => this.signal.artist(artistId))
  }
}
