import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetPassword } from './resetPassword'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.POST.mockReset())

describe('resetPassword', () => {
  it('sets the new password with the token from the email', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 201 }) })
    await expect(resetPassword({ token: 'tok-1', password: 'new-pass' })).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/reset-password', {
      body: { token: 'tok-1', password: 'new-pass' },
    })
  })

  it('fails with the API status when the request is refused', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 400 }) })
    await expect(resetPassword({ token: 'tok-1', password: 'new-pass' })).rejects.toMatchObject({
      status: 400,
    })
  })
})
