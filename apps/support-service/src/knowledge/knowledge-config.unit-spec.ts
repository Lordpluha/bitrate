import type { ConfigService } from '@nestjs/config'
import { describe, expect, it } from 'vitest'
import type { Env } from '../config/env.schema.js'
import { readKnowledgeConfig } from './knowledge-config.js'

type Values = Partial<Record<string, string>>

function configOf(env: Values): ConfigService<Env, true> {
  const fake = {
    get: (key: string) => env[key],
    getOrThrow: (key: string) => {
      const value = env[key]
      if (value === undefined) throw new Error(`Missing ${key}`)
      return value
    },
  }
  return fake as unknown as ConfigService<Env, true>
}

const complete: Values = {
  QDRANT_URL: 'http://qdrant:6333',
  OPENAI_API_KEY: 'sk-test',
  SUPPORT_EMBED_MODEL: 'openai:text-embedding-3-small',
  SUPPORT_KNOWLEDGE_DIR: '/knowledge',
}

describe('readKnowledgeConfig', () => {
  it('returns the whole config without an API key when Qdrant runs unauthenticated', () => {
    const result = readKnowledgeConfig(configOf(complete))

    expect(result).toEqual({
      qdrantUrl: 'http://qdrant:6333',
      openaiApiKey: 'sk-test',
      embedModel: 'openai:text-embedding-3-small',
      knowledgeDir: '/knowledge',
    })
    expect(result).not.toHaveProperty('qdrantApiKey')
  })

  it('passes the Qdrant API key through when it is set', () => {
    const result = readKnowledgeConfig(configOf({ ...complete, QDRANT_API_KEY: 'q-key' }))

    expect(result).toMatchObject({ qdrantUrl: 'http://qdrant:6333', qdrantApiKey: 'q-key' })
  })

  it('is absent without a Qdrant URL', () => {
    expect(readKnowledgeConfig(configOf({ ...complete, QDRANT_URL: undefined }))).toBeUndefined()
  })

  it('is absent without an OpenAI key', () => {
    expect(
      readKnowledgeConfig(configOf({ ...complete, OPENAI_API_KEY: undefined })),
    ).toBeUndefined()
  })

  it('is absent when neither is configured', () => {
    expect(readKnowledgeConfig(configOf({}))).toBeUndefined()
  })
})
