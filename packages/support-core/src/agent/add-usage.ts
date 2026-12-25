import type { TokenUsage } from '../domain.js'

/** Adds one step's usage to the turn's; cache counts appear only once a step reports them. */
export function addUsage(total: TokenUsage, step: TokenUsage): void {
  total.inputTokens += step.inputTokens
  total.outputTokens += step.outputTokens
  if (step.cacheReadTokens) {
    total.cacheReadTokens = (total.cacheReadTokens ?? 0) + step.cacheReadTokens
  }
  if (step.cacheWriteTokens) {
    total.cacheWriteTokens = (total.cacheWriteTokens ?? 0) + step.cacheWriteTokens
  }
}
