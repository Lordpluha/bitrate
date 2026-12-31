import { inject, Injectable } from '@angular/core'
import {
  REENCRYPTION_BATCH_SIZE,
  type ReencryptionBatch,
  TrackReencryptionRepository,
} from '@domain/track'

/** Queues the next batch of published, unencrypted tracks for encryption. */
@Injectable({ providedIn: 'root' })
export class ReencryptTracksUseCase {
  private readonly reencryption = inject(TrackReencryptionRepository)

  /** @throws {EncryptionKeyMissingError} When the API has no key to encrypt with. */
  execute(): Promise<ReencryptionBatch> {
    return this.reencryption.queueBatch(REENCRYPTION_BATCH_SIZE)
  }
}
