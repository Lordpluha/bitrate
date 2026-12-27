import { vi } from 'vitest'
import { TrackRepository } from '@domain/track'
import { notStubbed } from '../not-stubbed'

/** `TrackRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubTrackRepository extends TrackRepository {
  readonly listMock = vi.fn<TrackRepository['list']>(notStubbed('TrackRepository.list'))
  readonly getByIdMock = vi.fn<TrackRepository['getById']>(notStubbed('TrackRepository.getById'))
  readonly reprocessMock = vi.fn<TrackRepository['reprocess']>(
    notStubbed('TrackRepository.reprocess'),
  )
  readonly takeDownMock = vi.fn<TrackRepository['takeDown']>(notStubbed('TrackRepository.takeDown'))
  readonly takeDownManyMock = vi.fn<TrackRepository['takeDownMany']>(
    notStubbed('TrackRepository.takeDownMany'),
  )
  readonly restoreMock = vi.fn<TrackRepository['restore']>(notStubbed('TrackRepository.restore'))
  readonly listProcessingAttemptsMock = vi.fn<TrackRepository['listProcessingAttempts']>(
    notStubbed('TrackRepository.listProcessingAttempts'),
  )
  readonly probeAudioMock = vi.fn<TrackRepository['probeAudio']>(
    notStubbed('TrackRepository.probeAudio'),
  )

  override list(...args: Parameters<TrackRepository['list']>): ReturnType<TrackRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<TrackRepository['getById']>
  ): ReturnType<TrackRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override reprocess(
    ...args: Parameters<TrackRepository['reprocess']>
  ): ReturnType<TrackRepository['reprocess']> {
    return this.reprocessMock(...args)
  }

  override takeDown(
    ...args: Parameters<TrackRepository['takeDown']>
  ): ReturnType<TrackRepository['takeDown']> {
    return this.takeDownMock(...args)
  }

  override takeDownMany(
    ...args: Parameters<TrackRepository['takeDownMany']>
  ): ReturnType<TrackRepository['takeDownMany']> {
    return this.takeDownManyMock(...args)
  }

  override restore(
    ...args: Parameters<TrackRepository['restore']>
  ): ReturnType<TrackRepository['restore']> {
    return this.restoreMock(...args)
  }

  override listProcessingAttempts(
    ...args: Parameters<TrackRepository['listProcessingAttempts']>
  ): ReturnType<TrackRepository['listProcessingAttempts']> {
    return this.listProcessingAttemptsMock(...args)
  }

  override probeAudio(
    ...args: Parameters<TrackRepository['probeAudio']>
  ): ReturnType<TrackRepository['probeAudio']> {
    return this.probeAudioMock(...args)
  }
}
