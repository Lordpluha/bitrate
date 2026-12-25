import { describe, expect, it } from 'vitest'
import { ADMIN_API, API_BASE_URL } from './api.config'
import { ENV } from './env.generated'

describe('API_BASE_URL', () => {
  it('keeps the configured URL intact apart from a trailing slash', () => {
    expect(ENV.apiUrl.startsWith(API_BASE_URL)).toBe(true)
    expect(ENV.apiUrl.length - API_BASE_URL.length).toBeLessThanOrEqual(1)
    expect(API_BASE_URL.endsWith('/')).toBe(false)
  })

  it('hangs the admin endpoints off the base URL', () => {
    expect(ADMIN_API).toBe(`${API_BASE_URL}/api/v1/admin`)
  })
})
