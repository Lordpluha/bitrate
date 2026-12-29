import { api } from '@/lib/api/client'

import { requestPasswordReset } from './request-password-reset'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const input = { email: 'maya@test.dev' }

function respondWith(status: number) {
  jest.mocked(api.POST).mockResolvedValue({ data: undefined, response: new Response(null, { status }) } as never)
}

describe('requestPasswordReset', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('sends the input to /api/v1/auth/forgot-password', async () => {
    respondWith(200)
    await expect(requestPasswordReset(input)).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/forgot-password', { body: input })
  })

  it('rejects with the status of a refused request', async () => {
    respondWith(429)
    await expect(requestPasswordReset(input)).rejects.toMatchObject({ status: 429 })
  })
})
