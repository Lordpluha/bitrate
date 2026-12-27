import type { OAuthAcceptance } from '@common/auth-cookies'

/** What a listener social sign-in start request asked for, read from its query. */
export type OAuthStartQuery = {
  acceptLegal?: string
  restoreAccount?: string
  /** `native` when a desktop or mobile app opened the flow in the system browser. */
  client?: string
  /** The app's S256 PKCE challenge; required when `client` is `native`. */
  codeChallenge?: string
}

/** What a listener accepted before leaving for the provider. */
export type ListenerAcceptance = Pick<OAuthAcceptance, 'acceptLegal' | 'restoreAccount'>

/** The acceptance a start request carries; only the literal `true` counts. */
export function acceptanceOf({ acceptLegal, restoreAccount }: OAuthStartQuery): ListenerAcceptance {
  return {
    acceptLegal: acceptLegal === 'true',
    ...(restoreAccount === 'true' ? { restoreAccount: true } : {}),
  }
}
