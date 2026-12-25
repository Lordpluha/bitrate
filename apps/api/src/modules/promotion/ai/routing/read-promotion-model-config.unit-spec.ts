import type { AppConfig } from '@common/config'
import { describe, expect, it } from '@jest/globals'
import { readPromotionModelConfig } from './read-promotion-model-config'

const reader =
  (env: Partial<Record<keyof AppConfig, unknown>>) =>
  (key: keyof AppConfig): unknown =>
    env[key]

describe('readPromotionModelConfig', () => {
  it('reads each task primary and its trimmed fallback', () => {
    const config = readPromotionModelConfig(
      reader({
        PROMOTION_MODEL_PLAN: 'anthropic:claude-sonnet-5-5',
        PROMOTION_MODEL_PLAN_FALLBACK: '  mistral:mistral-large-4  ',
        PROMOTION_MODEL_COPY: 'anthropic:claude-sonnet-5-5',
        PROMOTION_MODEL_COPY_FALLBACK: 'mistral:mistral-large-4',
        PROMOTION_MODEL_TRANSLATE: 'anthropic:claude-haiku-5-5',
        PROMOTION_MODEL_TRANSLATE_FALLBACK: '',
        PROMOTION_MODEL_CHECK: 'anthropic:claude-haiku-5-5',
      }),
    )
    expect(config).toEqual({
      plan: { primary: 'anthropic:claude-sonnet-5-5', fallback: 'mistral:mistral-large-4' },
      copy: { primary: 'anthropic:claude-sonnet-5-5', fallback: 'mistral:mistral-large-4' },
      translate: { primary: 'anthropic:claude-haiku-5-5', fallback: undefined },
      check: { primary: 'anthropic:claude-haiku-5-5', fallback: undefined },
    })
  })
})
