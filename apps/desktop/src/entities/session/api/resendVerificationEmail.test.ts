import { afterEach, describe, expect, it, vi } from 'vitest'
import { resendVerificationEmail } from './resendVerificationEmail'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.POST.mockReset())

describe('resendVerificationEmail', () => {
  it('asks the API to send the verification email again', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 201 }) })
    await expect(resendVerificationEmail('ann@example.com')).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/verify-email/resend', {
      body: { email: 'ann@example.com' },
    })
  })

  it('fails with the API status when the request is refused', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 400 }) })
    await expect(resendVerificationEmail('ann@example.com')).rejects.toMatchObject({ status: 400 })
  })
})
