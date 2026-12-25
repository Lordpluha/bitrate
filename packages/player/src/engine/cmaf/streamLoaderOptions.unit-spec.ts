import { describe, expect, it } from 'vitest'
import { resolveStreamLoaderOptions } from './streamLoaderOptions'

describe('resolveStreamLoaderOptions', () => {
  it('applies every default when the caller supplies nothing', () => {
    expect(resolveStreamLoaderOptions({})).toEqual({
      targetBufferSeconds: 30,
      sourceOpenTimeoutMs: 10_000,
      retry: { maxAttempts: 3, timeoutMs: 15_000, baseDelayMs: 200 },
    })
  })

  it('keeps a caller-supplied buffer target', () => {
    expect(resolveStreamLoaderOptions({ targetBufferSeconds: 12 }).targetBufferSeconds).toBe(12)
  })

  it('keeps valid strictly positive timeouts', () => {
    const options = resolveStreamLoaderOptions({ sourceOpenTimeoutMs: 5, requestTimeoutMs: 7 })

    expect(options.sourceOpenTimeoutMs).toBe(5)
    expect(options.retry.timeoutMs).toBe(7)
  })

  it.each([
    ['zero', 0],
    ['negative', -5],
    ['NaN', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
  ])('falls back from a %s timeout', (_label, value) => {
    const options = resolveStreamLoaderOptions({
      sourceOpenTimeoutMs: value,
      requestTimeoutMs: value,
    })

    expect(options.sourceOpenTimeoutMs).toBe(10_000)
    expect(options.retry.timeoutMs).toBe(15_000)
  })

  it('keeps a valid retry delay, including zero', () => {
    expect(resolveStreamLoaderOptions({ retryBaseDelayMs: 50 }).retry.baseDelayMs).toBe(50)
    expect(resolveStreamLoaderOptions({ retryBaseDelayMs: 0 }).retry.baseDelayMs).toBe(0)
  })

  it.each([
    ['negative', -1],
    ['NaN', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
  ])('falls back from a %s retry delay', (_label, value) => {
    expect(resolveStreamLoaderOptions({ retryBaseDelayMs: value }).retry.baseDelayMs).toBe(200)
  })
})
