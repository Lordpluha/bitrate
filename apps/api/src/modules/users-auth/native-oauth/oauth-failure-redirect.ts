import { nativeOAuthRedirect } from './native-oauth-redirect'

/** One failed listener sign-in and who started it. */
interface FailureInput {
  /** The `oauth_*` code to report. */
  code: string
  /** Whether a native app started the flow; it is told in the app, the web on its login page. */
  isNative: boolean
  /** The listener web app origin. */
  userHost: string
}

/** Where a failed listener social sign-in sends the browser. */
export function oauthFailureRedirect({ code, isNative, userHost }: FailureInput): string {
  return isNative ? nativeOAuthRedirect({ error: code }) : `${userHost}/login?error=${code}`
}
