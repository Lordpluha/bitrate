import { describe, expect, it, jest } from '@jest/globals'
import { type PromotionModelConfig, PromotionModelConfigError, parseModelRef } from '../routing'
import { createPromotionModels } from './create-promotion-models'

/** Each call builds a new object, so a reused model proves the cache served it. */
jest.mock('@ai-sdk/anthropic', () => ({
  createAnthropic: (settings: { apiKey?: string }) => (modelId: string) => ({
    provider: 'anthropic',
    modelId,
    apiKey: settings.apiKey,
  }),
}))
jest.mock('@ai-sdk/mistral', () => ({
  createMistral: (settings: { apiKey?: string }) => (modelId: string) => ({
    provider: 'mistral',
    modelId,
    apiKey: settings.apiKey,
  }),
}))

const anthropicOnly: PromotionModelConfig = {
  plan: { primary: 'anthropic:claude-sonnet-5-5' },
  copy: { primary: 'anthropic:claude-sonnet-5-5' },
  translate: { primary: 'anthropic:claude-haiku-5-5' },
  check: { primary: 'anthropic:claude-haiku-5-5' },
}
const withFallback: PromotionModelConfig = {
  ...anthropicOnly,
  plan: { primary: 'anthropic:claude-sonnet-5-5', fallback: 'mistral:mistral-large-4' },
}
const SONNET = parseModelRef('anthropic:claude-sonnet-5-5')
const LARGE = parseModelRef('mistral:mistral-large-4')
const keys = { anthropicApiKey: 'anthropic-key', mistralApiKey: 'mistral-key' }

describe('createPromotionModels', () => {
  it('resolves the configured routes', () => {
    const models = createPromotionModels(withFallback, keys)
    expect(models.routes.plan).toEqual({ primary: SONNET, fallback: LARGE })
    expect(models.routes.copy.fallback).toBeNull()
  })

  it('builds each model with its own provider and API key', () => {
    const models = createPromotionModels(withFallback, keys)
    expect(models.languageModel(SONNET)).toEqual({
      provider: 'anthropic',
      modelId: 'claude-sonnet-5-5',
      apiKey: 'anthropic-key',
    })
    expect(models.languageModel(LARGE)).toEqual({
      provider: 'mistral',
      modelId: 'mistral-large-4',
      apiKey: 'mistral-key',
    })
  })

  it('builds a model once and reuses it', () => {
    const models = createPromotionModels(anthropicOnly, keys)
    const first = models.languageModel(SONNET)
    expect(first).toBeDefined()
    expect(models.languageModel(SONNET)).toBe(first)
  })

  it('has no model for a provider without a key', () => {
    const models = createPromotionModels(anthropicOnly, { anthropicApiKey: 'anthropic-key' })
    expect(() => models.languageModel(LARGE)).toThrow(PromotionModelConfigError)
    expect(() => models.languageModel(LARGE)).toThrow(/No API key for "mistral"/)
  })

  it('fails at startup when a routed provider has no key', () => {
    expect(() => createPromotionModels(withFallback, { anthropicApiKey: 'anthropic-key' })).toThrow(
      PromotionModelConfigError,
    )
    expect(() => createPromotionModels(anthropicOnly, { mistralApiKey: 'mistral-key' })).toThrow(
      PromotionModelConfigError,
    )
  })

  it('fails at startup when a routed model has no price', () => {
    const unpriced = { ...anthropicOnly, copy: { primary: 'anthropic:claude-unknown-1' } }
    expect(() => createPromotionModels(unpriced, keys)).toThrow(PromotionModelConfigError)
    expect(() => createPromotionModels(unpriced, keys)).toThrow(/anthropic:claude-unknown-1/)
  })
})
