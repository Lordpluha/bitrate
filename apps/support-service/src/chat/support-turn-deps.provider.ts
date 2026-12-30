import { FIXED_TEXTS } from '@bitrate/support-core'
import type { FactoryProvider } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Env } from '../config/env.schema.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { createSupportResponder } from './create-support-responder.js'
import { PrismaSupportBudget } from './prisma-support-budget.js'
import { PrismaSupportTurnStore } from './prisma-support-turn.store.js'
import { readSupportChatConfig } from './support-chat-config.js'
import { SUPPORT_CONVERSATION_TOKEN_CAP } from './support-limits.js'
import { SUPPORT_TURN_DEPS, type SupportTurnDeps } from './support-turn-deps.js'

/** Wires a turn to Prisma, the monthly budget and, when configured, the support agent. */
export const supportTurnDepsProvider: FactoryProvider<SupportTurnDeps> = {
  provide: SUPPORT_TURN_DEPS,
  inject: [ConfigService, PrismaService],
  useFactory: (configService: ConfigService<Env, true>, prisma: PrismaService): SupportTurnDeps => {
    const config = readSupportChatConfig(configService)
    return {
      store: new PrismaSupportTurnStore(prisma),
      budget: new PrismaSupportBudget(
        prisma,
        configService.getOrThrow('SUPPORT_CHAT_MODEL'),
        configService.getOrThrow('SUPPORT_MONTHLY_BUDGET_USD'),
      ),
      responder: config ? createSupportResponder(config) : undefined,
      handoffText: (locale) => FIXED_TEXTS[locale].handoff,
      conversationTokenCap: SUPPORT_CONVERSATION_TOKEN_CAP,
    }
  },
}
