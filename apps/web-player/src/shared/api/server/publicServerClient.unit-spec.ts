import { afterEach, describe, expect, it, vi } from 'vitest'

const createClient = vi.hoisted(() => vi.fn(() => ({})))

vi.mock('server-only', () => ({}))
vi.mock('openapi-fetch', () => ({ default: createClient }))

describe('publicServerClient', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
    createClient.mockClear()
  })

  it('talks to the API origin the server is configured with', async () => {
    vi.stubEnv('API_URL', 'http://api.internal:3000')

    await import('./publicServerClient')

    expect(createClient).toHaveBeenCalledWith({
      baseUrl: 'http://api.internal:3000',
    })
  })
})
