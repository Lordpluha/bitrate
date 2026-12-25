import { api } from '@/lib/api/client'

import { verifyTwoFactor } from './verify-two-factor'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const answer = (status: number) =>
  jest.mocked(api.POST).mockResolvedValue({
    data: undefined,
    response: new Response(null, { status }),
  } as never)

describe('verifyTwoFactor', () => {
  it('sends the code; the pending token travels in its cookie', async () => {
    answer(200)

    await verifyTwoFactor({ code: '123456' })

    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/2fa/verify-login', {
      body: { pendingToken: 'pending-token-from-http-only-cookie', code: '123456' },
    })
  })

  it('fails on a wrong or expired code', async () => {
    answer(401)

    await expect(verifyTwoFactor({ code: '000000' })).rejects.toThrow()
  })
})
