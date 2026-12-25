import type { MessageKey } from '@/shared/i18n/types'

/** The `oauth_*` codes the API reports to the app, and what each one tells the listener. */
const MESSAGES: Partial<Record<string, MessageKey>> = {
  legal_acceptance_required: 'auth.social.failed.legal',
  oauth_account_exists: 'auth.social.failed.accountExists',
  oauth_account_unavailable: 'auth.social.failed.accountUnavailable',
  oauth_deletion_pending: 'auth.social.failed.deletionPending',
  oauth_email_missing: 'auth.social.failed.emailMissing',
  oauth_email_unverified: 'auth.social.failed.emailMissing',
  oauth_state_mismatch: 'auth.social.failed.expired',
  oauth_unavailable: 'auth.social.failed.unavailable',
}

/** The message for a failed social sign-in; anything unexpected gets the general one. */
export const socialFailureKey = (code: string): MessageKey =>
  MESSAGES[code] ?? 'auth.social.failed.generic'
