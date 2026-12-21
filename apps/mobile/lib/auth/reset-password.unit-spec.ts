import { api } from '@/lib/api/client'

import { resetPassword } from './reset-password'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const input = { token: 'reset-token', password: 'secret1' }

function respondWith(status: number) {
  jest.mocked(api.POST).mockResolvedValue({ data: undefined, response: new Response(null, { status }) } as never)
}

describe('resetPassword', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('sends the input to /api/v1/auth/reset-password', async () => {
    respondWith(200)
    await expect(resetPassword(input)).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/reset-password', { body: input })
  })

  it('rejects with the status of a refused request', async () => {
    respondWith(400)
    await expect(resetPassword(input)).rejects.toMatchObject({ status: 400 })
  })
})
