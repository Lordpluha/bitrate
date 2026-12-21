import { afterEach, describe, expect, it, vi } from 'vitest'
import { verifyTwoFactorLogin } from './verifyTwoFactorLogin'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.POST.mockReset())

describe('verifyTwoFactorLogin', () => {
  it('sends the code with a placeholder for the cookie-held pending token', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 200 }) })
    await expect(verifyTwoFactorLogin('123456')).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/2fa/verify-login', {
      body: { pendingToken: expect.any(String), code: '123456' },
    })
  })

  it('fails with the API status when the code is wrong', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 401 }) })
    await expect(verifyTwoFactorLogin('000000')).rejects.toMatchObject({ status: 401 })
  })
})
