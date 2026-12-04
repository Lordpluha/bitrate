/**
 * Permanently deletes listener accounts whose grace period is over, and the acceptance records the
 * Privacy Policy no longer needs. One job scheduler in the API process; the sweep is idempotent.
 */
export const ACCOUNT_PURGE_QUEUE = 'account-purge'
export const ACCOUNT_PURGE_JOB = 'purge'
export const ACCOUNT_PURGE_SCHEDULER_ID = 'account-purge-sweep'
export const ACCOUNT_PURGE_EVERY_MS = 6 * 60 * 60 * 1000
