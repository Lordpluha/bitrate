import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiOperation, ApiProduces, ApiResponse } from '@nestjs/swagger'

/** The artist's notification centre, live, as Server-Sent Events. */
export function StreamArtistNotificationsSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: "Stream the artist's notifications live",
      description:
        'Server-Sent Events. A `feed` event on connect and after every change to the releases, tasks, deliveries or reviews the feed is derived from; each carries the same JSON as `GET /artists/me/notifications`. Comment frames keep the connection open. Deadlines that pass with nothing written send no event, so keep a slow poll alongside.',
    }),
    ApiProduces('text/event-stream'),
    ApiResponse({ status: HttpStatus.OK, description: 'The event stream' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid session' }),
  )
}
