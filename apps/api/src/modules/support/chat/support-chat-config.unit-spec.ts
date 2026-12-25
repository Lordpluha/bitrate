import type { AppConfig } from '@common/config'
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { ConfigService } from '@nestjs/config'
import { readSupportChatConfig } from './support-chat-config'

const KEYS = [
  'ANTHROPIC_API_KEY',
  'OPENAI_API_KEY',
  'QDRANT_URL',
  'QDRANT_API_KEY',
  'SUPPORT_CHAT_MODEL',
  'SUPPORT_EMBED_MODEL',
] as const

const complete = {
  ANTHROPIC_API_KEY: 'sk-ant',
  OPENAI_API_KEY: 'sk-openai',
  QDRANT_URL: 'http://qdrant:6333',
  SUPPORT_CHAT_MODEL: 'anthropic:claude-haiku-5-5',
  SUPPORT_EMBED_MODEL: 'openai:text-embedding-3-small',
}

type SupportEnv = Partial<Record<(typeof KEYS)[number], string>>

const read = (env: SupportEnv) => readSupportChatConfig(new ConfigService<AppConfig>(env))

describe('readSupportChatConfig', () => {
  const saved = new Map<string, string | undefined>()

  // ConfigService also reads process.env; keep the developer's shell out of these tests.
  beforeEach(() => {
    for (const key of KEYS) {
      saved.set(key, process.env[key])
      delete process.env[key]
    }
  })

  afterEach(() => {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    saved.clear()
  })

  it('returns everything the assistant needs when all parts are configured', () => {
    expect(read({ ...complete, QDRANT_API_KEY: 'qdrant-key' })).toEqual({
      chatModel: 'anthropic:claude-haiku-5-5',
      embedModel: 'openai:text-embedding-3-small',
      anthropicApiKey: 'sk-ant',
      openaiApiKey: 'sk-openai',
      qdrantUrl: 'http://qdrant:6333',
      qdrantApiKey: 'qdrant-key',
    })
  })

  it('leaves the Qdrant key out when Qdrant runs without one', () => {
    const config = read(complete)

    expect(config).toBeDefined()
    expect(config).not.toHaveProperty('qdrantApiKey')
  })

  it.each(['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'QDRANT_URL'] as const)(
    'is absent without %s, so conversations go to an operator',
    (missing) => {
      const env: SupportEnv = { ...complete }
      delete env[missing]

      expect(read(env)).toBeUndefined()
    },
  )

  it('is absent when nothing is configured', () => {
    expect(read({})).toBeUndefined()
  })
})
