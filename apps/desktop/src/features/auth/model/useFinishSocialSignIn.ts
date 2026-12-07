import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { exchangeSocialSignIn } from '@/entities/session/api/exchangeSocialSignIn'
import { sessionQuery } from '@/entities/session/api/sessionQuery'
import { takeSignInVerifier } from '@/entities/session/model/pendingSocialSignIn'
import { ROUTES } from '@/shared/config/routes'

/** What the `bitrate://auth/callback` link carried, as the deep-link router passed it on. */
export type SocialCallback = { code: string | null; error: string | null }

/** Why the sign-in cannot finish: an `oauth_*` code from the API, or one of the app's own. */
export type SocialSignInFailure = { code: string } | null

class ExpiredSignIn extends Error {}

/**
 * Finishes a social sign-in when the browser brings the app its one-time code: redeems it with
 * the verifier this renderer kept, then opens the player or the 2FA step like a password login.
 * Runs once per mount, so a StrictMode double effect cannot spend the one-time verifier twice.
 */
export const useFinishSocialSignIn = ({ code, error }: SocialCallback) => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const started = useRef(false)

  const exchange = useMutation({
    mutationFn: async (oneTimeCode: string) => {
      const codeVerifier = takeSignInVerifier()
      if (!codeVerifier) throw new ExpiredSignIn()
      return exchangeSocialSignIn({ code: oneTimeCode, codeVerifier })
    },
    meta: { silent: true },
    onSuccess: async (outcome) => {
      if (outcome === 'needs-2fa') return navigate({ href: ROUTES.twoFactorLogin, replace: true })
      await queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey })
      return navigate({ href: ROUTES.home, replace: true })
    },
  })

  useEffect(() => {
    if (started.current) return
    started.current = true
    if (code) exchange.mutate(code)
    else if (error === 'oauth_cancelled') void navigate({ href: ROUTES.login, replace: true })
  }, [code, error, exchange, navigate])

  const failure: SocialSignInFailure =
    error && error !== 'oauth_cancelled'
      ? { code: error }
      : exchange.error instanceof ExpiredSignIn
        ? { code: 'oauth_state_mismatch' }
        : exchange.isError
          ? { code: 'oauth_failed' }
          : !code && !error
            ? { code: 'oauth_failed' }
            : null

  return { failure }
}
