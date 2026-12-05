import { describe, expect, it } from '@jest/globals'
import { envSchema } from '../../../../../env.schema'
import { PROMOTION_TASKS } from './promotion-tasks'
import { readPromotionModelConfig } from './read-promotion-model-config'
import { resolvePromotionRoutes } from './resolve-promotion-routes'

const requiredEnv = {
  WEB_HOST: 'http://localhost:3001',
  JWT_SECRET: 'test-secret-with-sufficient-length',
  DATABASE_URL: 'postgresql://user:password@localhost:5432/test',
  REDIS_HOST: 'localhost',
  S3_ENDPOINT: 'http://localhost:8333',
  S3_BUCKET: 'bitrate-audio',
  S3_ACCESS_KEY: 'access-key',
  S3_SECRET_KEY: 'secret-key',
}

describe('default promotion routes', () => {
  it('start with only an Anthropic key, because no task has a fallback by default', () => {
    const env = envSchema.parse({
      ...requiredEnv,
      PROMOTION_AI_ENABLED: 'true',
      ANTHROPIC_API_KEY: 'sk-ant-test',
    })
    const config = readPromotionModelConfig((key) => env[key as keyof typeof env])

    const routes = resolvePromotionRoutes(config, new Set(['anthropic']))

    for (const task of PROMOTION_TASKS) {
      expect(routes[task].primary.provider).toBe('anthropic')
      expect(routes[task].fallback).toBeNull()
    }
  })
})
