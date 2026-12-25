import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/apiClient'
import { exchangeSocialSignIn } from './exchangeSocialSignIn'

vi.mock('@/shared/api/apiClient', () => ({ apiClient: { POST: vi.fn() } }))

const answer = (data: unknown, status = 200) =>
  vi.mocked(apiClient.POST).mockResolvedValue({
    data,
    response: new Response(null, { status }),
  } as never)

describe('exchangeSocialSignIn', () => {
  beforeEach(() => vi.mocked(apiClient.POST).mockReset())

  it('posts the code with the verifier through the loopback origin', async () => {
    answer(undefined)

    await exchangeSocialSignIn({ code: 'one-time', codeVerifier: 'the-verifier' })

    expect(apiClient.POST).toHaveBeenCalledWith('/api/v1/auth/oauth/exchange', {
      body: { code: 'one-time', codeVerifier: 'the-verifier' },
    })
  })

  it('is signed in when the API answers without a body', async () => {
    answer(undefined)

    await expect(exchangeSocialSignIn({ code: 'c', codeVerifier: 'v' })).resolves.toBe('signed-in')
  })

  it('needs the second factor when the API says so', async () => {
    answer({ requires2fa: true })

    await expect(exchangeSocialSignIn({ code: 'c', codeVerifier: 'v' })).resolves.toBe('needs-2fa')
  })

  it('rejects a refused code', async () => {
    answer(undefined, 401)

    await expect(exchangeSocialSignIn({ code: 'c', codeVerifier: 'v' })).rejects.toThrow()
  })
})
