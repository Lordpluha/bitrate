import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { APP_FILTER } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ThrottlerModule } from '@nestjs/throttler'
import { SentryGlobalFilter, SentryModule } from '@sentry/nestjs/setup'
import { LoggerModule } from 'nestjs-pino'
import { AppConfigModule } from './config/config.module.js'
import type { Env } from './config/env.schema.js'
import { HealthController } from './health.controller.js'
import { MeNotificationsController } from './me-notifications.controller.js'
import { MetricsController } from './metrics.controller.js'
import { MetricsService } from './metrics.service.js'
import { NotificationController } from './notification.controller.js'
import { NotificationService } from './notification.service.js'
import { PrismaService } from './prisma/prisma.service.js'

const PROBE_URL = /^\/(health\/|metrics)/

@Module({
  imports: [
    SentryModule.forRoot(),
    AppConfigModule,
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        redact: ['req.headers.authorization', 'req.headers.cookie'],
        autoLogging: { ignore: ({ url = '' }) => PROBE_URL.test(url) },
      },
    }),
    // The API's default limit. Counted in memory, so per replica.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
      }),
    }),
  ],
  controllers: [
    NotificationController,
    MeNotificationsController,
    HealthController,
    MetricsController,
  ],
  providers: [
    NotificationService,
    PrismaService,
    MetricsService,
    { provide: APP_FILTER, useClass: SentryGlobalFilter },
  ],
})
export class NotificationModule {}
