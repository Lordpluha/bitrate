import { getApiErrorMessage } from '@shared/api/feedback'
import type { Translate, TranslationKey } from '@shared/i18n'

type GetSignInFailureInput = {
  /** `?error=` the OAuth callback redirected back with. */
  oauthError: string | null
  /** Why the last email/password attempt was rejected. */
  submitError: unknown
  t: Translate
}

type SignInFailure = {
  /** How the listener can keep an account they deleted, when that is why the sign-in stopped. */
  keepAccount?: 'password' | 'social'
  message: string
  title: string
}

/**
 * The `?error=` codes the OAuth callbacks redirect back with, and what each one tells the user.
 * Any other code falls back to the generic message.
 */
const OAUTH_FAILURE_MESSAGES: Partial<Record<string, TranslationKey>> = {
  legal_acceptance_required: 'auth.login.failed.oauthLegal',
  oauth_account_exists: 'auth.login.failed.oauthAccountExists',
  oauth_account_unavailable: 'auth.login.failed.oauthAccountUnavailable',
  oauth_cancelled: 'auth.login.failed.oauthCancelled',
  oauth_email_missing: 'auth.login.failed.oauthEmailMissing',
  oauth_email_unverified: 'auth.login.failed.oauthEmailUnverified',
  oauth_state_mismatch: 'auth.login.failed.oauthExpired',
  oauth_unavailable: 'auth.login.failed.oauthUnavailable',
}

const DELETION_PENDING = 'errors.auth.account_deletion_pending'

const isDeletionPending = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === DELETION_PENDING

/** What the sign-in alert says, or null when nothing failed. The latest attempt wins. */
export const getSignInFailure = ({
  oauthError,
  submitError,
  t,
}: GetSignInFailureInput): SignInFailure | null => {
  if (isDeletionPending(submitError)) {
    return {
      keepAccount: 'password',
      message: t('auth.login.deleting.password'),
      title: t('auth.login.deleting'),
    }
  }
  if (submitError) {
    return {
      message: getApiErrorMessage(
        submitError,
        t('auth.login.failed.credentials'),
      ),
      title: t('auth.login.failed'),
    }
  }
  if (oauthError === 'oauth_deletion_pending') {
    return {
      keepAccount: 'social',
      message: t('auth.login.deleting.social'),
      title: t('auth.login.deleting'),
    }
  }
  if (!oauthError) return null
  return {
    message: t(OAUTH_FAILURE_MESSAGES[oauthError] ?? 'auth.login.failed.oauth'),
    title: t('auth.login.failed'),
  }
}
