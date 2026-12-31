type RunMode = { paid: false } | { paid: true; apiKey: string; capMicroUsd: number }

/** Paid only with all three set, so running the suite by accident costs nothing. */
export function readRunMode(env: Readonly<Record<string, string | undefined>>): RunMode {
  if (env.PROMOTION_EVAL_RUN !== 'yes') return { paid: false }
  const cap = Number(env.PROMOTION_EVAL_MAX_USD)
  if (!(cap > 0)) throw new Error('Set PROMOTION_EVAL_MAX_USD to the approved budget in dollars')
  if (!env.ANTHROPIC_API_KEY) throw new Error('Set ANTHROPIC_API_KEY for the paid run')
  return { paid: true, apiKey: env.ANTHROPIC_API_KEY, capMicroUsd: Math.round(cap * 1e6) }
}
