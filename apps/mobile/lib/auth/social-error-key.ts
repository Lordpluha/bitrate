import type { TranslationKey } from '@/lib/i18n/messages/en'

/** The `oauth_*` codes the API reports to the app, and what each one tells the listener. */
const MESSAGES: Partial<Record<string, TranslationKey>> = {
  legal_acceptance_required: 'auth.validation.legal',
  oauth_account_exists: 'auth.social.failed.accountExists',
  oauth_account_unavailable: 'auth.social.failed.accountUnavailable',
  oauth_deletion_pending: 'auth.social.failed.deletionPending',
  oauth_email_missing: 'auth.social.failed.emailMissing',
  oauth_email_unverified: 'auth.social.failed.emailMissing',
  oauth_unavailable: 'auth.social.failed.unavailable',
}

/** The message for a failed social sign-in; anything unexpected gets the general one. */
export function socialErrorKey(code: string): TranslationKey {
  return MESSAGES[code] ?? 'auth.social.failed'
}
