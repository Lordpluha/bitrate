import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { APP_FILTER } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ScheduleModule } from '@nestjs/schedule'
import { ThrottlerModule } from '@nestjs/throttler'
import { SentryGlobalFilter, SentryModule } from '@sentry/nestjs/setup'
import { LoggerModule } from 'nestjs-pino'
import { SupportChatModule } from './chat/support-chat.module.js'
import { AppConfigModule } from './config/config.module.js'
import type { Env } from './config/env.schema.js'
import { HealthController } from './health/health.controller.js'
import { SupportInboxModule } from './inbox/support-inbox.module.js'
import { InternalServer } from './internal/internal-server.js'
import { SupportKnowledgeModule } from './knowledge/support-knowledge.module.js'
import { LeaseModule } from './lease/lease.module.js'
import { MetricsModule } from './metrics/metrics.module.js'
import { PrismaModule } from './prisma/prisma.module.js'
import { SupportRetentionScheduler } from './retention/support-retention.scheduler.js'
import { SupportTelegramModule } from './telegram/support-telegram.module.js'
import { UserPurgeController } from './users/user-purge.controller.js'

const PROBE_URL = /^\/(health\/|metrics)/

@Module({
  imports: [
    SentryModule.forRoot(),
    AppConfigModule,
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        redact: [
          'req.headers.authorization',
          'req.headers.cookie',
          // Opens a guest's conversation.
          'req.headers["x-support-token"]',
          'req.headers["x-telegram-bot-api-secret-token"]',
        ],
        autoLogging: { ignore: ({ url = '' }) => PROBE_URL.test(url) },
      },
    }),
    // The API's default limit. Counted in memory, so per replica.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
      }),
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    LeaseModule,
    MetricsModule,
    SupportChatModule,
    SupportKnowledgeModule,
    SupportTelegramModule,
    SupportInboxModule,
  ],
  controllers: [HealthController, UserPurgeController],
  providers: [
    SupportRetentionScheduler,
    InternalServer,
    { provide: APP_FILTER, useClass: SentryGlobalFilter },
  ],
})
export class AppModule {}
