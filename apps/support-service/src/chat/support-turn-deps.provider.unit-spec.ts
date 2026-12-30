import { FIXED_TEXTS } from '@bitrate/support-core'
import { ConfigService } from '@nestjs/config'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Env } from '../config/env.schema.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { PrismaSupportBudget } from './prisma-support-budget.js'
import { PrismaSupportTurnStore } from './prisma-support-turn.store.js'
import { SUPPORT_CONVERSATION_TOKEN_CAP } from './support-limits.js'
import type { SupportTurnDeps } from './support-turn-deps.js'
import { supportTurnDepsProvider } from './support-turn-deps.provider.js'

const mockResponder = { respond: vi.fn() }
const mockResponderConfigs: unknown[] = []

vi.mock('./create-support-responder.js', () => ({
  createSupportResponder: (config: unknown) => {
    mockResponderConfigs.push(config)
    return mockResponder
  },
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
  } as unknown as ConfigService<Env, true>
}

const prisma = {} as PrismaService

const build = (config: ConfigService<Env, true>, db: PrismaService) =>
  supportTurnDepsProvider.useFactory(config, db) as SupportTurnDeps

describe('supportTurnDepsProvider', () => {
  afterEach(() => {
    mockResponderConfigs.length = 0
  })

  it('is built from the config and Prisma', () => {
    expect(supportTurnDepsProvider.inject).toEqual([ConfigService, PrismaService])
  })

  it('wires a turn to Prisma, the monthly budget and the conversation cap', () => {
    const deps = build(configWith({}), prisma)

    expect(deps.store).toBeInstanceOf(PrismaSupportTurnStore)
    expect(deps.budget).toBeInstanceOf(PrismaSupportBudget)
    expect(deps.conversationTokenCap).toBe(SUPPORT_CONVERSATION_TOKEN_CAP)
  })

  it('runs without an assistant when its keys are not configured', () => {
    const deps = build(configWith({}), prisma)

    expect(deps.responder).toBeUndefined()
    expect(mockResponderConfigs).toEqual([])
  })

  it('creates the assistant when its keys are configured', () => {
    const deps = build(configWith(AGENT_KEYS), prisma)

    expect(deps.responder).toBe(mockResponder)
    expect(mockResponderConfigs).toEqual([
      expect.objectContaining({
        anthropicApiKey: 'anthropic-key',
        qdrantUrl: 'http://qdrant:6333',
      }),
    ])
  })

  it('hands off with the fixed text of the conversation locale', () => {
    const deps = build(configWith({}), prisma)

    expect(deps.handoffText('uk')).toBe(FIXED_TEXTS.uk.handoff)
    expect(deps.handoffText('en')).toBe(FIXED_TEXTS.en.handoff)
  })
})
