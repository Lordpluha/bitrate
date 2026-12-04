/** Message keys the `HttpExceptionFilter` translates — never literal English. */
export const ACCOUNT_DELETION_ERRORS = {
  /** The credentials are right, but the owner deleted the account and may still cancel that. */
  PENDING: 'errors.auth.account_deletion_pending',
  NOT_CONFIRMED: 'errors.auth.account_deletion_not_confirmed',
} as const
