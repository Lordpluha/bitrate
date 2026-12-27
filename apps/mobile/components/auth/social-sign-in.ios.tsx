import type { SocialSignInProps } from './social-sign-in.types'

/**
 * Not offered on iOS yet. App Store Review Guideline 4.8 requires Sign in with Apple next to any
 * third-party sign-in, and Bitrate has no Apple provider; until it does, iOS keeps email login.
 */
export function SocialSignIn(_props: SocialSignInProps) {
  return null
}
