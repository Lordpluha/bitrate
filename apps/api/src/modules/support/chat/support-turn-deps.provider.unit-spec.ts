import type { AppConfig } from '@common/config'
import { REDIS_CLIENT } from '@infra/cache/cache.constants'
import { PrismaService } from '@infra/prisma/prisma.service'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { ConfigService } from '@nestjs/config'
import type { Redis } from 'ioredis'
import { PrismaSupportTurnStore } from './prisma-support-turn.store'
import { RedisSupportBudget } from './redis-support-budget'
import { SUPPORT_CONVERSATION_TOKEN_CAP } from './support-limits'
import { supportTurnDepsProvider } from './support-turn-deps.provider'

const mockResponder = { respond: jest.fn() }
const mockResponderConfigs: unknown[] = []

jest.mock('./create-support-responder', () => ({
  createSupportResponder: (config: unknown) => {
    mockResponderConfigs.push(config)
    return Promise.resolve(mockResponder)
  },
}))

jest.mock('../knowledge/load-support-core', () => ({
  loadSupportCore: async () => ({
    FIXED_TEXTS: {
      en: { handoff: 'An operator will reply.' },
      uk: { handoff: 'Оператор відповість.' },
    },
  }),
}))

const BASE: Record<string, string | number> = {
  SUPPORT_CHAT_MODEL: 'anthropic:claude-haiku-5-5',
  SUPPORT_EMBED_MODEL: 'openai:text-embedding-3-small',
  SUPPORT_MONTHLY_BUDGET_USD: 10,
}

const AGENT_KEYS = {
  ANTHROPIC_API_KEY: 'anthropic-key',
  OPENAI_API_KEY: 'openai-key',
  QDRANT_URL: 'http://qdrant:6333',
}

function configWith(values: Record<string, string | number>) {
  const all = { ...BASE, ...values }
  return {
    get: (key: string) => all[key],
    getOrThrow: (key: string) => all[key],
  } as unknown as ConfigService<AppConfig>
}

const redis = { get: jest.fn(), incrby: jest.fn(), expire: jest.fn() } as unknown as Redis
const prisma = {} as PrismaService

describe('supportTurnDepsProvider', () => {
  afterEach(() => {
    mockResponderConfigs.length = 0
  })

  it('is built from the config, Prisma and the Redis client', () => {
    expect(supportTurnDepsProvider.inject).toEqual([ConfigService, PrismaService, REDIS_CLIENT])
  })

  it('wires a turn to Prisma, the Redis budget and the conversation cap', async () => {
    const deps = await supportTurnDepsProvider.useFactory(configWith({}), prisma, redis)

    expect(deps.store).toBeInstanceOf(PrismaSupportTurnStore)
    expect(deps.budget).toBeInstanceOf(RedisSupportBudget)
    expect(deps.conversationTokenCap).toBe(SUPPORT_CONVERSATION_TOKEN_CAP)
  })

  it('runs without an assistant when its keys are not configured', async () => {
    const deps = await supportTurnDepsProvider.useFactory(configWith({}), prisma, redis)

    expect(deps.responder).toBeUndefined()
    expect(mockResponderConfigs).toEqual([])
  })

  it('creates the assistant when its keys are configured', async () => {
    const deps = await supportTurnDepsProvider.useFactory(configWith(AGENT_KEYS), prisma, redis)

    expect(deps.responder).toBe(mockResponder)
    expect(mockResponderConfigs).toEqual([
      expect.objectContaining({
        anthropicApiKey: 'anthropic-key',
        qdrantUrl: 'http://qdrant:6333',
      }),
    ])
  })

  it('hands off with the fixed text of the conversation locale', async () => {
    const deps = await supportTurnDepsProvider.useFactory(configWith({}), prisma, redis)

    await expect(deps.handoffText('uk')).resolves.toBe('Оператор відповість.')
    await expect(deps.handoffText('en')).resolves.toBe('An operator will reply.')
  })
})
