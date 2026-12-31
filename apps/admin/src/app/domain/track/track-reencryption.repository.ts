import type { ReencryptionBatch } from './track-reencryption'

/**
 * Encrypting tracks that were published before encryption existed. Apart from `TrackRepository`
 * because it works on the whole catalog, never on one track.
 */
export abstract class TrackReencryptionRepository {
  /** Published tracks still without encryption. */
  abstract countRemaining(): Promise<number>
  /**
   * Queues up to `limit` of them, oldest first; each stays playable while it converts.
   *
   * @throws {EncryptionKeyMissingError} When the API has no key to encrypt with.
   */
  abstract queueBatch(limit: number): Promise<ReencryptionBatch>
}
