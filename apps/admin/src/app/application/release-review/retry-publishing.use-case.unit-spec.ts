import { TestBed } from '@angular/core/testing'
import {
  type ListReleaseSubmissionsQuery,
  type ReleaseChangesRequest,
  type ReleaseDecisionRequest,
  ReleaseReviewRepository,
  type ReleaseSubmission,
  type ReleaseSubmissionDetail,
  type SubmissionReview,
} from '@domain/release-review'
import { ActionNotAllowedError, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RetryPublishingUseCase, TakeDownReleaseUseCase } from './retry-publishing.use-case'

const retryPublishing = vi.fn<(id: string) => Promise<void>>()
const takeDown = vi.fn<(id: string) => Promise<void>>()

class StubReleaseRepository extends ReleaseReviewRepository {
  override list(_query: ListReleaseSubmissionsQuery): Promise<Page<ReleaseSubmission>> {
    throw new Error('not used')
  }
  override getById(_id: string): Promise<ReleaseSubmissionDetail> {
    throw new Error('not used')
  }
  override audioUrl(_releaseId: string, _trackId: string): string {
    throw new Error('not used')
  }
  override approve(_input: ReleaseDecisionRequest): Promise<SubmissionReview> {
    throw new Error('not used')
  }
  override requestChanges(_input: ReleaseChangesRequest): Promise<SubmissionReview> {
    throw new Error('not used')
  }
  override retryPublishing(id: string): Promise<void> {
    return retryPublishing(id)
  }
  override takeDown(id: string): Promise<void> {
    return takeDown(id)
  }
}

const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

function submission(status: ReleaseSubmission['status']): ReleaseSubmission {
  return {
    id: ID,
    title: 'Static Lines',
    kind: 'EP',
    status,
    coverUrl: null,
    submittedAt: new Date('2026-10-20T09:00:00.000Z'),
    updatedAt: new Date('2026-10-20T09:00:00.000Z'),
    artistId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
    artistUsername: 'kite.harbor',
    trackCount: 5,
  }
}

describe('release publishing actions', () => {
  beforeEach(() => {
    retryPublishing.mockReset().mockResolvedValue(undefined)
    takeDown.mockReset().mockResolvedValue(undefined)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ReleaseReviewRepository, useClass: StubReleaseRepository }],
    })
  })

  describe('RetryPublishingUseCase', () => {
    it('restarts publishing a release whose publishing failed', async () => {
      await TestBed.inject(RetryPublishingUseCase).execute(submission('PUBLISH_FAILED'))

      expect(retryPublishing).toHaveBeenCalledWith(ID)
    })

    it('refuses a release whose publishing has not failed, without calling the API', () => {
      expect(() =>
        TestBed.inject(RetryPublishingUseCase).execute(submission('PUBLISHING')),
      ).toThrow(ActionNotAllowedError)
      expect(retryPublishing).not.toHaveBeenCalled()
    })
  })

  describe('TakeDownReleaseUseCase', () => {
    it('takes down a live release', async () => {
      await TestBed.inject(TakeDownReleaseUseCase).execute(submission('RELEASED'))

      expect(takeDown).toHaveBeenCalledWith(ID)
    })

    it('refuses a release that is not live, without calling the API', () => {
      expect(() => TestBed.inject(TakeDownReleaseUseCase).execute(submission('SUBMITTED'))).toThrow(
        ActionNotAllowedError,
      )
      expect(takeDown).not.toHaveBeenCalled()
    })
  })
})
