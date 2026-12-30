import {
  Controller,
  Get,
  Logger,
  ServiceUnavailableException,
  VERSION_NEUTRAL,
} from '@nestjs/common'
import { ApiExcludeController } from '@nestjs/swagger'
import { PrismaService } from '../prisma/prisma.service.js'

@ApiExcludeController()
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  private readonly logger = new Logger(HealthController.name)

  constructor(private readonly prisma: PrismaService) {}

  /** The process answers. */
  @Get('live')
  live() {
    return { status: 'ok' }
  }

  /** Requests can be served. The broker is left out: without it the web chat still works. */
  @Get('ready')
  async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`
    } catch (error) {
      this.logger.error('PostgreSQL is unreachable', error)
      throw new ServiceUnavailableException('Service is not ready')
    }
    return { status: 'ok' }
  }
}
