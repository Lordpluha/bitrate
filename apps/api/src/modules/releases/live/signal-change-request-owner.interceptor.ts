import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import type { Request } from 'express'
import type { Observable } from 'rxjs'
// biome-ignore lint/style/useImportType: Nest needs this class in emitted constructor metadata.
import { ArtistFeedSignal } from './artist-feed.signal'
import { signalAfterWrite } from './signal-after-write'

/** On staff routes addressed by change request (`:id`): the release owner's feed is rebuilt. */
@Injectable()
export class SignalChangeRequestOwnerInterceptor implements NestInterceptor {
  constructor(private readonly signal: ArtistFeedSignal) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>()
    const requestId = request.params?.id
    if (typeof requestId !== 'string') return next.handle()
    return signalAfterWrite(request.method, next, () => this.signal.changeRequest(requestId))
  }
}
