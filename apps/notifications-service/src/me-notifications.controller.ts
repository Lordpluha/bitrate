import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  StandardSchemaValidationPipe,
  UseGuards,
} from '@nestjs/common'
import {
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ThrottlerGuard } from '@nestjs/throttler'
import { z } from 'zod'
import { CurrentUserId, USER_ACCESS_COOKIE, UserAuthGuard } from './auth/user-auth.guard.js'
import { NotificationService } from './notification.service.js'

/** Page and limit with the API's defaults and bounds. */
const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

type Pagination = z.infer<typeof paginationSchema>

/** The API's `/v1/me/notifications` routes, answered from this service's database. */
@ApiTags('Notifications')
@ApiCookieAuth(USER_ACCESS_COOKIE)
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
@UseGuards(ThrottlerGuard, UserAuthGuard)
@Controller({ path: 'me/notifications', version: '1' })
export class MeNotificationsController {
  constructor(private readonly notifications: NotificationService) {}

  @ApiOperation({ summary: "List the caller's notifications, newest first" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get()
  list(
    @CurrentUserId() userId: string,
    @Query({ schema: paginationSchema, pipes: [new StandardSchemaValidationPipe()] })
    { page, limit }: Pagination,
  ) {
    return this.notifications.list(userId, page, limit)
  }

  @ApiOperation({ summary: "Mark every one of the caller's notifications as read" })
  @HttpCode(204)
  @Put('read-all')
  readAll(@CurrentUserId() userId: string) {
    return this.notifications.readAll(userId)
  }

  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiNotFoundResponse({ description: 'Notification not found' })
  @HttpCode(204)
  @Put(':id/read')
  read(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.notifications.read(userId, id)
  }
}
