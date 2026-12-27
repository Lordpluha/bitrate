import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { type ReactNode, StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exchangeSocialSignIn } from '@/entities/session/api/exchangeSocialSignIn'
import { takeSignInVerifier } from '@/entities/session/model/pendingSocialSignIn'
import { type SocialCallback, useFinishSocialSignIn } from './useFinishSocialSignIn'

const navigate = vi.fn(() => Promise.resolve())

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
vi.mock('@/entities/session/api/exchangeSocialSignIn', () => ({ exchangeSocialSignIn: vi.fn() }))
vi.mock('@/entities/session/model/pendingSocialSignIn', () => ({ takeSignInVerifier: vi.fn() }))

const finish = (callback: SocialCallback) => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </StrictMode>
  )
  const hook = renderHook(() => useFinishSocialSignIn(callback), { wrapper })
  return { ...hook, invalidate }
}

describe('useFinishSocialSignIn', () => {
  beforeEach(() => {
    navigate.mockClear()
    vi.mocked(exchangeSocialSignIn).mockReset()
    vi.mocked(takeSignInVerifier).mockReset().mockReturnValue('the-verifier')
  })

  it('redeems the code once, refreshes the session and opens the player', async () => {
    vi.mocked(exchangeSocialSignIn).mockResolvedValue('signed-in')

    const { result, invalidate } = finish({ code: 'one-time', error: null })

    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ href: '/main', replace: true }))
    expect(exchangeSocialSignIn).toHaveBeenCalledTimes(1)
    expect(exchangeSocialSignIn).toHaveBeenCalledWith({
      code: 'one-time',
      codeVerifier: 'the-verifier',
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['session', 'me'] })
    expect(result.current.failure).toBeNull()
  })

  it('opens the 2FA step when the account has it on', async () => {
    vi.mocked(exchangeSocialSignIn).mockResolvedValue('needs-2fa')

    const { invalidate } = finish({ code: 'one-time', error: null })

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ href: '/auth/login/2fa', replace: true }),
    )
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('reports an expired sign-in when no verifier is waiting', async () => {
    vi.mocked(takeSignInVerifier).mockReturnValue(null)

    const { result } = finish({ code: 'one-time', error: null })

    await waitFor(() => expect(result.current.failure).toEqual({ code: 'oauth_state_mismatch' }))
    expect(exchangeSocialSignIn).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('reports a failed sign-in when the API refuses the code', async () => {
    vi.mocked(exchangeSocialSignIn).mockRejectedValue(new Error('401'))

    const { result } = finish({ code: 'one-time', error: null })

    await waitFor(() => expect(result.current.failure).toEqual({ code: 'oauth_failed' }))
    expect(navigate).not.toHaveBeenCalled()
  })

  it('reports the error the API sent back without exchanging anything', async () => {
    const { result } = finish({ code: null, error: 'oauth_account_exists' })

    expect(result.current.failure).toEqual({ code: 'oauth_account_exists' })
    await Promise.resolve()
    expect(exchangeSocialSignIn).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('goes back to login quietly when the user cancelled at the provider', async () => {
    const { result } = finish({ code: null, error: 'oauth_cancelled' })

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ href: '/auth/login', replace: true }),
    )
    expect(navigate).toHaveBeenCalledTimes(1)
    expect(result.current.failure).toBeNull()
  })

  it('reports a failed sign-in for a link without a code or an error', () => {
    const { result } = finish({ code: null, error: null })

    expect(result.current.failure).toEqual({ code: 'oauth_failed' })
    expect(exchangeSocialSignIn).not.toHaveBeenCalled()
  })
})
