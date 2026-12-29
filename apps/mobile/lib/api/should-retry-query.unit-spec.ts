import { ApiRequestError } from './api-request-error'
import { shouldRetryQuery } from './should-retry-query'

describe('shouldRetryQuery', () => {
  it.each([400, 401, 403, 404, 422, 429])('never retries a %i response', (status) => {
    expect(shouldRetryQuery(0, new ApiRequestError('x', status))).toBe(false)
  })

  it('retries a server error until two attempts have failed', () => {
    const error = new ApiRequestError('x', 500)
    expect(shouldRetryQuery(0, error)).toBe(true)
    expect(shouldRetryQuery(1, error)).toBe(true)
    expect(shouldRetryQuery(2, error)).toBe(false)
  })

  it('retries a network failure until two attempts have failed', () => {
    const error = new TypeError('Network request failed')
    expect(shouldRetryQuery(1, error)).toBe(true)
    expect(shouldRetryQuery(2, error)).toBe(false)
  })

  it('reads a status only from an API error', () => {
    expect(shouldRetryQuery(0, { status: 404 })).toBe(true)
  })
})
