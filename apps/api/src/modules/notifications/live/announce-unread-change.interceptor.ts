import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import type { Request } from 'express'
import type { Observable } from 'rxjs'
import { concatMap } from 'rxjs/operators'
// biome-ignore lint/style/useImportType: Nest needs this class in emitted constructor metadata.
import { NotificationLivePublisher } from './notification-live.publisher'

type ListenerRequest = Request & { user?: { id: string } }

/**
 * After a listener's route succeeds, tells their other open tabs that the unread count moved.
 * For routes that mark notifications read.
 */
@Injectable()
export class AnnounceUnreadChangeInterceptor implements NestInterceptor {
  constructor(private readonly live: NotificationLivePublisher) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const userId = context.switchToHttp().getRequest<ListenerRequest>().user?.id
    return next.handle().pipe(
      concatMap(async (value: unknown) => {
        if (userId) await this.live.unreadChanged(userId)
        return value
      }),
    )
  }
}
