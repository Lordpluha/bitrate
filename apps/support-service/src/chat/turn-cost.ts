import type { TokenUsage } from '@bitrate/support-core'
import type { ModelPrice } from './model-prices.js'

/** A turn's cost in micro-dollars; the cached prompt tokens are part of `inputTokens`. */
export function turnCost(usage: TokenUsage, price: ModelPrice): number {
  const read = usage.cacheReadTokens ?? 0
  const written = usage.cacheWriteTokens ?? 0
  const uncached = Math.max(0, usage.inputTokens - read - written)
  return (
    uncached * price.input +
    written * price.cacheWrite +
    read * price.cacheRead +
    usage.outputTokens * price.output
  )
}
