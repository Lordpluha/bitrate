import type { LanguageModelUsage } from 'ai'
import type { TokenUsage } from '../domain.js'

/** The AI SDK's usage → the core's; cache counts appear only when the provider used its cache. */
export function toTokenUsage(usage: LanguageModelUsage): TokenUsage {
  const { cacheReadTokens, cacheWriteTokens } = usage.inputTokenDetails
  return {
    inputTokens: usage.inputTokens ?? 0,
    outputTokens: usage.outputTokens ?? 0,
    ...(cacheReadTokens ? { cacheReadTokens } : {}),
    ...(cacheWriteTokens ? { cacheWriteTokens } : {}),
  }
}
