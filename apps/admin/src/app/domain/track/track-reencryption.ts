/** Tracks one re-encryption batch queues. The API's own default; the worker paces them. */
export const REENCRYPTION_BATCH_SIZE = 25

/** What one batch did. */
export type ReencryptionBatch = {
  queued: number
  /** Passed over: already converting, or their source file is missing or unreadable. */
  skipped: number
  /** Published tracks still unencrypted, those just queued included. */
  remaining: number
}
