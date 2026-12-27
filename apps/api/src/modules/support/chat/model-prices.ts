/**
 * List prices in US dollars per million tokens, which equals micro-dollars per token.
 * Checked against Anthropic's model table on 2026-11-23; update with SUPPORT_CHAT_MODEL.
 * Prompt-cache writes (5-minute entries) cost 1.25× input; reads cost a fraction of input.
 */
export interface ModelPrice {
  input: number
  output: number
  cacheWrite: number
  cacheRead: number
}

const PRICES: Readonly<Record<string, ModelPrice>> = {
  'anthropic:claude-haiku-5-5': { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
  'anthropic:claude-sonnet-5-5': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
}

/** Unknown models are priced like Sonnet 5.5, so a misconfiguration cannot spend for free. */
const CONSERVATIVE_PRICE: ModelPrice = { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.2 }

export function modelPrice(modelId: string): ModelPrice {
  return PRICES[modelId] ?? CONSERVATIVE_PRICE
}
