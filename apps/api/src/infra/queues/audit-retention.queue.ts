/** Deletes audit rows 12 months after they were written (Privacy Policy). Idempotent. */
export const AUDIT_RETENTION_QUEUE = 'audit-retention'
export const AUDIT_RETENTION_JOB = 'purge'
export const AUDIT_RETENTION_SCHEDULER_ID = 'audit-retention-purge'
export const AUDIT_RETENTION_EVERY_MS = 24 * 60 * 60 * 1000
