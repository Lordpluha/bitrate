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
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GetReleaseSubmissionUseCase } from './get-release-submission.use-case'
import { ListReleaseSubmissionsUseCase } from './list-release-submissions.use-case'

const list = vi.fn<(query: ListReleaseSubmissionsQuery) => Promise<Page<ReleaseSubmission>>>()
const getById = vi.fn<(id: string) => Promise<ReleaseSubmissionDetail>>()
const audioUrl = vi.fn<(releaseId: string, trackId: string) => string>()

class StubReleaseRepository extends ReleaseReviewRepository {
  override list(query: ListReleaseSubmissionsQuery): Promise<Page<ReleaseSubmission>> {
    return list(query)
  }
  override getById(id: string): Promise<ReleaseSubmissionDetail> {
    return getById(id)
  }
  override audioUrl(releaseId: string, trackId: string): string {
    return audioUrl(releaseId, trackId)
  }
  override approve(_input: ReleaseDecisionRequest): Promise<SubmissionReview> {
    throw new Error('not used')
  }
  override requestChanges(_input: ReleaseChangesRequest): Promise<SubmissionReview> {
    throw new Error('not used')
  }
  override retryPublishing(_id: string): Promise<void> {
    throw new Error('not used')
  }
  override takeDown(_id: string): Promise<void> {
    throw new Error('not used')
  }
}

const submission: ReleaseSubmission = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Static Lines',
  kind: 'EP',
  status: 'SUBMITTED',
  coverUrl: null,
  submittedAt: new Date('2026-10-20T09:00:00.000Z'),
  updatedAt: new Date('2026-10-20T09:00:00.000Z'),
  artistId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  artistUsername: 'kite.harbor',
  trackCount: 0,
}

const page: Page<ReleaseSubmission> = {
  items: [submission],
  total: 1,
  page: 2,
  limit: DEFAULT_PAGE_SIZE,
}

describe('release submission reads', () => {
  beforeEach(() => {
    list.mockReset().mockResolvedValue(page)
    getById.mockReset()
    audioUrl.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ReleaseReviewRepository, useClass: StubReleaseRepository }],
    })
  })

  it('returns the submission the repository finds by id', async () => {
    const detail: ReleaseSubmissionDetail = {
      ...submission,
      upc: null,
      scheduledAt: null,
      masterOwnerType: null,
      masterOwnerName: null,
      writersConfirmedAt: null,
      accuracyConfirmedAt: null,
      tracks: [],
      contributors: [],
      splits: [],
      territories: [],
      destinations: [],
      blockerCodes: [],
      noticeCodes: [],
      reviews: [],
    }
    getById.mockResolvedValue(detail)

    expect(await TestBed.inject(GetReleaseSubmissionUseCase).execute(submission.id)).toBe(detail)
    expect(getById).toHaveBeenCalledWith(submission.id)
  })

  it('gives the streaming address of one submitted master', () => {
    audioUrl.mockReturnValue('https://api.test/releases/r/tracks/t/audio')

    expect(TestBed.inject(GetReleaseSubmissionUseCase).audioUrl('r', 't')).toBe(
      'https://api.test/releases/r/tracks/t/audio',
    )
    expect(audioUrl).toHaveBeenCalledWith('r', 't')
  })

  it('lists one default-sized page with the given filter', async () => {
    const result = await TestBed.inject(ListReleaseSubmissionsUseCase).execute({
      page: 2,
      filter: { status: 'PUBLISH_FAILED', query: 'static' },
    })

    expect(result).toBe(page)
    expect(list).toHaveBeenCalledWith({
      page: 2,
      limit: DEFAULT_PAGE_SIZE,
      filter: { status: 'PUBLISH_FAILED', query: 'static' },
    })
  })

  it('lists without narrowing when no filter is given', async () => {
    await TestBed.inject(ListReleaseSubmissionsUseCase).execute({ page: 1 })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })
})
