import { api } from '@/lib/api/client'

import { logIn } from './log-in'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const credentials = { email: 'maya@test.dev', password: 'secret' }

function respondWith(status: number, data?: object) {
  jest.mocked(api.POST).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('logIn', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('sends the credentials to the login endpoint', async () => {
    respondWith(200, {})
    await logIn(credentials)
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/login', { body: credentials })
  })

  it('reports a completed sign-in', async () => {
    respondWith(200, { requires2fa: false })
    await expect(logIn(credentials)).resolves.toEqual({ kind: 'signed-in' })
  })

  it('asks for the second factor with its pending token', async () => {
    respondWith(200, { requires2fa: true, pendingToken: 'pending-1' })
    await expect(logIn(credentials)).resolves.toEqual({ kind: 'two-factor', pendingToken: 'pending-1' })
  })

  it('treats a second-factor answer without a token as signed in', async () => {
    respondWith(200, { requires2fa: true })
    await expect(logIn(credentials)).resolves.toEqual({ kind: 'signed-in' })
  })

  it('treats a pending token without the second-factor flag as signed in', async () => {
    respondWith(200, { requires2fa: false, pendingToken: 'pending-1' })
    await expect(logIn(credentials)).resolves.toEqual({ kind: 'signed-in' })
  })

  it('treats an empty body as signed in', async () => {
    respondWith(204)
    await expect(logIn(credentials)).resolves.toEqual({ kind: 'signed-in' })
  })

  it('rejects with the status of a refused sign-in', async () => {
    respondWith(401, { message: 'Unauthorized' })
    await expect(logIn(credentials)).rejects.toMatchObject({ status: 401 })
  })
})
