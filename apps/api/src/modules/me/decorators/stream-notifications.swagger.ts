import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiOperation, ApiProduces, ApiResponse } from '@nestjs/swagger'

/** Live notifications for the caller as Server-Sent Events. */
export function StreamNotificationsSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: "Stream the caller's notifications live",
      description:
        'Server-Sent Events; each event carries JSON. `ready` `{ unreadCount }` on connect, `notification` `{ notification, unreadCount }` for each new notification (the same shape as one item of `GET /me/notifications`), `unread` `{ unreadCount }` when notifications are read elsewhere. Comment frames keep the connection open. After a reconnect, re-read `GET /me/notifications`: events published while disconnected are not replayed.',
    }),
    ApiProduces('text/event-stream'),
    ApiResponse({ status: HttpStatus.OK, description: 'The event stream' }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid session' }),
  )
}
