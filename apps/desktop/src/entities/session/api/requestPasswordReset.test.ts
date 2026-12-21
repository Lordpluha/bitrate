import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestPasswordReset } from './requestPasswordReset'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.POST.mockReset())

describe('requestPasswordReset', () => {
  it('asks the API to email a reset link to the address', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 201 }) })
    await expect(requestPasswordReset('ann@example.com')).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/forgot-password', {
      body: { email: 'ann@example.com' },
    })
  })

  it('fails with the API status when the request is refused', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 400 }) })
    await expect(requestPasswordReset('ann@example.com')).rejects.toMatchObject({ status: 400 })
  })
})
