import { afterEach, describe, expect, it, vi } from 'vitest'
import { login } from './login'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.POST.mockReset())

const answer = (data: unknown, status = 200, error?: unknown): FetchResult => ({
  data,
  error,
  response: new Response(null, { status }),
})

const credentials = { email: 'ann@example.com', password: 'secret-pass' }

describe('login', () => {
  it('sends the email and password to the login endpoint', async () => {
    api.POST.mockResolvedValue(answer(undefined))
    await login(credentials)
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/login', { body: credentials })
  })

  it('signs in when the API answers with an empty body', async () => {
    api.POST.mockResolvedValue(answer(undefined))
    await expect(login(credentials)).resolves.toBe('signed-in')
  })

  it('signs in when the API answers with null', async () => {
    api.POST.mockResolvedValue(answer(null))
    await expect(login(credentials)).resolves.toBe('signed-in')
  })

  it('asks for the second step when the API requires a 2FA code', async () => {
    api.POST.mockResolvedValue(answer({ requires2fa: true }))
    await expect(login(credentials)).resolves.toBe('needs-2fa')
  })

  it('rejects an answer that says 2FA is not required', async () => {
    api.POST.mockResolvedValue(answer({ requires2fa: false }))
    await expect(login(credentials)).rejects.toThrow()
  })

  it('rejects wrong credentials with the API status', async () => {
    api.POST.mockResolvedValue(answer(undefined, 401, { message: 'Invalid credentials' }))
    await expect(login(credentials)).rejects.toMatchObject({ status: 401 })
  })
})
