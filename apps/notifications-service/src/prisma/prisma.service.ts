import { Injectable, type OnApplicationShutdown } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaPg } from '@prisma/adapter-pg'
import type { Env } from '../config/env.schema.js'
import { type Prisma, PrismaClient } from '../generated/prisma/client.js'

/** Never returned to clients: it only keeps repeated events from creating a second row. */
const PRISMA_GLOBAL_OMIT = {
  notification: { dedupeKey: true },
} as const satisfies Prisma.GlobalOmitConfig

/** The service's own database. Regenerate the client with `pnpm db:gen`. */
@Injectable()
export class PrismaService extends PrismaClient implements OnApplicationShutdown {
  constructor(config: ConfigService<Env, true>) {
    const connectionString = config.get('DATABASE_URL', { infer: true })
    super({ adapter: new PrismaPg({ connectionString }), omit: PRISMA_GLOBAL_OMIT })
  }

  /** Runs after the consumer has closed, so messages in progress can still be written. */
  async onApplicationShutdown() {
    await this.$disconnect()
  }
}
