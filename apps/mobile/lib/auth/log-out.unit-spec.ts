import { api } from '@/lib/api/client'

import { logOut } from './log-out'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

describe('logOut', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('asks the API to end the session', async () => {
    jest.mocked(api.POST).mockResolvedValue({ response: new Response(null, { status: 204 }) } as never)
    await logOut()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/logout')
  })

  it('still resolves when the request fails', async () => {
    jest.mocked(api.POST).mockRejectedValue(new TypeError('Network request failed'))
    await expect(logOut()).resolves.toBeUndefined()
  })
})
