import { api } from '@/lib/api/client'

import { verifyTwoFactor } from './verify-two-factor'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const input = { pendingToken: 'pending-1', code: '123456' }

function respondWith(status: number) {
  jest.mocked(api.POST).mockResolvedValue({ data: undefined, response: new Response(null, { status }) } as never)
}

describe('verifyTwoFactor', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('sends the input to /api/v1/auth/2fa/verify-login', async () => {
    respondWith(200)
    await expect(verifyTwoFactor(input)).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/2fa/verify-login', { body: input })
  })

  it('rejects with the status of a refused request', async () => {
    respondWith(401)
    await expect(verifyTwoFactor(input)).rejects.toMatchObject({ status: 401 })
  })
})
