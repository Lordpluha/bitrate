import { API_BASE_URL } from '@/lib/api/config'

/** The providers the API signs listeners in with. */
export type SocialProvider = 'google' | 'facebook'

type OAuthStartUrlInput = { provider: SocialProvider; challenge: string }

/**
 * Where the system browser starts a social sign-in. `client=native` makes the API end it on
 * `bitrate://auth/callback` with a one-time code instead of the web player; the documents are
 * accepted in the app before this URL is ever opened.
 */
export function oauthStartUrl({ provider, challenge }: OAuthStartUrlInput): string {
  const query = new URLSearchParams({
    acceptLegal: 'true',
    client: 'native',
    codeChallenge: challenge,
  })
  return `${API_BASE_URL}/api/v1/auth/oauth/${provider}?${query.toString()}`
}
