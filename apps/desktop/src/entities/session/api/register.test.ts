import { afterEach, describe, expect, it, vi } from 'vitest'
import { register } from './register'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.POST.mockReset())

const account = { username: 'ann', email: 'ann@example.com', password: 'secret-pass' }

describe('register', () => {
  it('creates the account with the legal terms accepted', async () => {
    api.POST.mockResolvedValue({ response: new Response(null, { status: 201 }) })
    await expect(register(account)).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/registration', {
      body: { ...account, acceptLegal: true },
    })
  })

  it('fails with the API status when the account cannot be created', async () => {
    api.POST.mockResolvedValue({
      error: { message: 'Email taken' },
      response: new Response(null, { status: 409 }),
    })
    await expect(register(account)).rejects.toMatchObject({ status: 409 })
  })
})
