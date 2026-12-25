import { invoke } from '@tauri-apps/api/core'
import { describe, expect, it, vi } from 'vitest'
import { startSocialSignIn } from './socialSignInCommand'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(() => Promise.resolve()) }))

describe('startSocialSignIn', () => {
  it('asks the native shell to open the provider with the challenge', async () => {
    await startSocialSignIn({ provider: 'google', codeChallenge: 'the-challenge' })

    expect(invoke).toHaveBeenCalledWith('start_social_sign_in', {
      provider: 'google',
      codeChallenge: 'the-challenge',
    })
  })

  it('fails when the shell refuses', async () => {
    vi.mocked(invoke).mockRejectedValueOnce('unsupported provider')

    await expect(startSocialSignIn({ provider: 'facebook', codeChallenge: 'x' })).rejects.toBe(
      'unsupported provider',
    )
  })
})
