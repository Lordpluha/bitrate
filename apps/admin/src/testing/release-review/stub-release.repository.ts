import { vi } from 'vitest'
import { ReleaseReviewRepository } from '@domain/release-review'
import { notStubbed } from '../not-stubbed'

/** `ReleaseReviewRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubReleaseRepository extends ReleaseReviewRepository {
  readonly listMock = vi.fn<ReleaseReviewRepository['list']>(
    notStubbed('ReleaseReviewRepository.list'),
  )
  readonly getByIdMock = vi.fn<ReleaseReviewRepository['getById']>(
    notStubbed('ReleaseReviewRepository.getById'),
  )
  readonly audioUrlMock = vi.fn<ReleaseReviewRepository['audioUrl']>(
    notStubbed('ReleaseReviewRepository.audioUrl'),
  )
  readonly approveMock = vi.fn<ReleaseReviewRepository['approve']>(
    notStubbed('ReleaseReviewRepository.approve'),
  )
  readonly requestChangesMock = vi.fn<ReleaseReviewRepository['requestChanges']>(
    notStubbed('ReleaseReviewRepository.requestChanges'),
  )
  readonly retryPublishingMock = vi.fn<ReleaseReviewRepository['retryPublishing']>(
    notStubbed('ReleaseReviewRepository.retryPublishing'),
  )
  readonly takeDownMock = vi.fn<ReleaseReviewRepository['takeDown']>(
    notStubbed('ReleaseReviewRepository.takeDown'),
  )

  override list(
    ...args: Parameters<ReleaseReviewRepository['list']>
  ): ReturnType<ReleaseReviewRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<ReleaseReviewRepository['getById']>
  ): ReturnType<ReleaseReviewRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override audioUrl(
    ...args: Parameters<ReleaseReviewRepository['audioUrl']>
  ): ReturnType<ReleaseReviewRepository['audioUrl']> {
    return this.audioUrlMock(...args)
  }

  override approve(
    ...args: Parameters<ReleaseReviewRepository['approve']>
  ): ReturnType<ReleaseReviewRepository['approve']> {
    return this.approveMock(...args)
  }

  override requestChanges(
    ...args: Parameters<ReleaseReviewRepository['requestChanges']>
  ): ReturnType<ReleaseReviewRepository['requestChanges']> {
    return this.requestChangesMock(...args)
  }

  override retryPublishing(
    ...args: Parameters<ReleaseReviewRepository['retryPublishing']>
  ): ReturnType<ReleaseReviewRepository['retryPublishing']> {
    return this.retryPublishingMock(...args)
  }

  override takeDown(
    ...args: Parameters<ReleaseReviewRepository['takeDown']>
  ): ReturnType<ReleaseReviewRepository['takeDown']> {
    return this.takeDownMock(...args)
  }
}
