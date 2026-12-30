import { timingSafeEqual } from 'node:crypto'
import {
  Controller,
  Get,
  Header,
  Headers,
  NotFoundException,
  UnauthorizedException,
  VERSION_NEUTRAL,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ApiExcludeController } from '@nestjs/swagger'
import { Registry } from '@prometheus-io/client'
import type { Env } from '../config/env.schema.js'
import { MetricsService } from './metrics.service.js'

/** Prometheus metrics behind the API's bearer token; without `METRICS_TOKEN` the route is off. */
@ApiExcludeController()
@Controller({ path: 'metrics', version: VERSION_NEUTRAL })
export class MetricsController {
  constructor(
    private readonly metrics: MetricsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get()
  @Header('Content-Type', Registry.PROMETHEUS_CONTENT_TYPE)
  @Header('Cache-Control', 'no-store')
  render(@Headers('authorization') authorization = '') {
    const token = this.config.get('METRICS_TOKEN', { infer: true })
    if (!token) throw new NotFoundException()
    const expected = Buffer.from(`Bearer ${token}`)
    const supplied = Buffer.from(authorization)
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied))
      throw new UnauthorizedException()
    return this.metrics.render()
  }
}
