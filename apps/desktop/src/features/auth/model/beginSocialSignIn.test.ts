import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPkce } from '@/entities/session/lib/createPkce'
import { takeSignInVerifier } from '@/entities/session/model/pendingSocialSignIn'
import { startSocialSignIn } from '@/shared/native/socialSignInCommand'
import { beginSocialSignIn } from './beginSocialSignIn'

vi.mock('@/shared/native/socialSignInCommand', () => ({ startSocialSignIn: vi.fn() }))
vi.mock('@/entities/session/lib/createPkce', () => ({ createPkce: vi.fn() }))

describe('beginSocialSignIn', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.mocked(startSocialSignIn).mockReset()
    vi.mocked(createPkce).mockResolvedValue({
      verifier: 'the-verifier',
      challenge: 'the-challenge',
    })
  })

  it('keeps the verifier and sends only the challenge to the native shell', async () => {
    await beginSocialSignIn('google')

    expect(takeSignInVerifier()).toBe('the-verifier')
    expect(startSocialSignIn).toHaveBeenCalledWith({
      provider: 'google',
      codeChallenge: 'the-challenge',
    })
  })

  it('fails when the shell cannot open the browser', async () => {
    vi.mocked(startSocialSignIn).mockRejectedValue(new Error('no browser'))

    await expect(beginSocialSignIn('facebook')).rejects.toThrow('no browser')
  })
})
