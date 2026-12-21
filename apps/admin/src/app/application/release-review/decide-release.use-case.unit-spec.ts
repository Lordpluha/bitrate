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
import { DecideReleaseUseCase } from './decide-release.use-case'

const approve = vi.fn<(input: ReleaseDecisionRequest) => Promise<SubmissionReview>>()
const requestChanges = vi.fn<(input: ReleaseChangesRequest) => Promise<SubmissionReview>>()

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
  override approve(input: ReleaseDecisionRequest): Promise<SubmissionReview> {
    return approve(input)
  }
  override requestChanges(input: ReleaseChangesRequest): Promise<SubmissionReview> {
    return requestChanges(input)
  }
  override retryPublishing(_id: string): Promise<void> {
    throw new Error('not used')
  }
  override takeDown(_id: string): Promise<void> {
    throw new Error('not used')
  }
}

const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const UPDATED_AT = new Date('2026-10-20T09:00:00.000Z')

function submission(overrides: Partial<ReleaseSubmission> = {}): ReleaseSubmission {
  return {
    id: ID,
    title: 'Static Lines',
    kind: 'EP',
    status: 'SUBMITTED',
    coverUrl: null,
    submittedAt: UPDATED_AT,
    updatedAt: UPDATED_AT,
    artistId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
    artistUsername: 'kite.harbor',
    trackCount: 5,
    ...overrides,
  }
}

const review: SubmissionReview = {
  id: 'review-1',
  decision: 'APPROVED',
  message: null,
  createdAt: UPDATED_AT,
  reviewerUsername: 'operator',
}

describe('DecideReleaseUseCase', () => {
  let useCase: DecideReleaseUseCase

  beforeEach(() => {
    approve.mockReset().mockResolvedValue(review)
    requestChanges.mockReset().mockResolvedValue(review)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ReleaseReviewRepository, useClass: StubReleaseRepository }],
    })
    useCase = TestBed.inject(DecideReleaseUseCase)
  })

  describe('approve', () => {
    it('approves the version the reviewer read, with the trimmed message', async () => {
      expect(await useCase.approve({ release: submission(), message: '  Looks good  ' })).toBe(
        review,
      )
      expect(approve).toHaveBeenCalledWith({
        id: ID,
        expectedUpdatedAt: UPDATED_AT,
        message: 'Looks good',
      })
    })

    it('sends no message when none or only whitespace is given', async () => {
      await useCase.approve({ release: submission() })
      await useCase.approve({ release: submission(), message: '   ' })

      expect(approve.mock.calls.map(([input]) => input.message)).toEqual([undefined, undefined])
    })

    it('refuses a release that is not awaiting review, without calling the API', () => {
      expect(() => useCase.approve({ release: submission({ status: 'READY' }) })).toThrow(
        ActionNotAllowedError,
      )
      expect(approve).not.toHaveBeenCalled()
    })
  })

  describe('requestChanges', () => {
    it('sends the trimmed feedback for the version the reviewer read', async () => {
      expect(
        await useCase.requestChanges({ release: submission(), message: '  Fix the cover  ' }),
      ).toBe(review)
      expect(requestChanges).toHaveBeenCalledWith({
        id: ID,
        expectedUpdatedAt: UPDATED_AT,
        message: 'Fix the cover',
      })
    })

    it('refuses empty feedback, without calling the API', () => {
      expect(() => useCase.requestChanges({ release: submission(), message: '   ' })).toThrow(
        ActionNotAllowedError,
      )
      expect(requestChanges).not.toHaveBeenCalled()
    })

    it('refuses a release that is not awaiting review, without calling the API', () => {
      expect(() =>
        useCase.requestChanges({
          release: submission({ status: 'REJECTED' }),
          message: 'Fix the cover',
        }),
      ).toThrow(ActionNotAllowedError)
      expect(requestChanges).not.toHaveBeenCalled()
    })
  })
})
