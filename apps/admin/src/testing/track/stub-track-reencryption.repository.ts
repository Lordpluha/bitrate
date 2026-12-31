import { vi } from 'vitest'
import { TrackReencryptionRepository } from '@domain/track'
import { notStubbed } from '../not-stubbed'

/** `TrackReencryptionRepository` with every method a `vi.fn`; an unstubbed call throws. */
export class StubTrackReencryptionRepository extends TrackReencryptionRepository {
  readonly countRemainingMock = vi.fn<TrackReencryptionRepository['countRemaining']>(
    notStubbed('TrackReencryptionRepository.countRemaining'),
  )
  readonly queueBatchMock = vi.fn<TrackReencryptionRepository['queueBatch']>(
    notStubbed('TrackReencryptionRepository.queueBatch'),
  )

  override countRemaining(): ReturnType<TrackReencryptionRepository['countRemaining']> {
    return this.countRemainingMock()
  }

  override queueBatch(
    ...args: Parameters<TrackReencryptionRepository['queueBatch']>
  ): ReturnType<TrackReencryptionRepository['queueBatch']> {
    return this.queueBatchMock(...args)
  }
}
