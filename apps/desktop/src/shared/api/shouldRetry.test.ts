import { describe, expect, it } from 'vitest'
import { ApiError } from './ApiError'
import { shouldRetry } from './shouldRetry'

describe('shouldRetry', () => {
  it.each([400, 401, 404, 499])('never retries a %i answer', (status) => {
    expect(shouldRetry(0, new ApiError(status, null))).toBe(false)
  })

  it.each([500, 503])('retries a %i answer', (status) => {
    expect(shouldRetry(0, new ApiError(status, null))).toBe(true)
  })

  it('retries a network failure', () => {
    expect(shouldRetry(0, new TypeError('Failed to fetch'))).toBe(true)
  })

  it('retries twice, then gives up', () => {
    const error = new ApiError(502, null)
    expect(shouldRetry(1, error)).toBe(true)
    expect(shouldRetry(2, error)).toBe(false)
    expect(shouldRetry(3, error)).toBe(false)
  })
})
