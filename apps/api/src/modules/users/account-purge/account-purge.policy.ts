const MS_PER_DAY = 86_400_000

/**
 * How long a deleted account can still be restored. One day short of the 30 the Privacy Policy
 * promises, so the periodic sweep always finishes inside them.
 */
export const ACCOUNT_GRACE_MS = 29 * MS_PER_DAY

/** How long proof of acceptance outlives the account. */
export const ACCEPTANCE_RETENTION_YEARS = 3
