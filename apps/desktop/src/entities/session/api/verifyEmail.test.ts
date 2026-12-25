import { afterEach, describe, expect, it, vi } from 'vitest'
import { verifyEmail } from './verifyEmail'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.POST.mockReset())

describe('verifyEmail', () => {
  it('sends the token from the verification email', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 201 }) })
    await expect(verifyEmail('token-123')).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/verify-email', {
      body: { token: 'token-123' },
    })
  })

  it('fails with the API status when the token is refused', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 400 }) })
    await expect(verifyEmail('expired')).rejects.toMatchObject({ status: 400 })
  })
})
