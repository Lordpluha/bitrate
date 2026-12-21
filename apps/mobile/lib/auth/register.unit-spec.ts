import { api } from '@/lib/api/client'

import { type RegisterInput, register } from './register'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const input: RegisterInput = { email: 'maya@test.dev', username: 'maya', password: 'secret1', acceptLegal: true }

function respondWith(status: number) {
  jest.mocked(api.POST).mockResolvedValue({ data: undefined, response: new Response(null, { status }) } as never)
}

describe('register', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('sends the input to /api/v1/auth/registration', async () => {
    respondWith(200)
    await expect(register(input)).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/registration', { body: input })
  })

  it('rejects with the status of a refused request', async () => {
    respondWith(409)
    await expect(register(input)).rejects.toMatchObject({ status: 409 })
  })
})
