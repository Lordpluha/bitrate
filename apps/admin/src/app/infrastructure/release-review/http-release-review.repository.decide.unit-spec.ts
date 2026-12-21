import { HttpErrorResponse } from '@angular/common/http'
import { ReleaseReviewError } from '@domain/release-review'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  DECISION_RESPONSE,
  RELEASES_BASE,
  RETRIED_RESPONSE,
  type ReleaseReviewHarness,
  setUpFailingReleaseReviewRepository,
  setUpReleaseReviewRepository,
} from './http-release-review.repository.fixture'
import { RELEASE_ID, REVIEW_ID } from './release-review.mapper.fixture'

const EXPECTED_UPDATED_AT = new Date('2026-09-14T13:00:00.000Z')

describe('HttpReleaseReviewRepository decisions', () => {
  let harness: ReleaseReviewHarness

  beforeEach(() => {
    harness = setUpReleaseReviewRepository()
  })

  afterEach(() => harness.http.verify())

  it('approves with the expected version and message and maps the review', async () => {
    const review = harness.repository.approve({
      id: RELEASE_ID,
      expectedUpdatedAt: EXPECTED_UPDATED_AT,
      message: 'Looks good',
    })

    const request = harness.http.expectOne(`${RELEASES_BASE}/${RELEASE_ID}/approve`)
    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({
      expectedUpdatedAt: '2026-09-14T13:00:00.000Z',
      message: 'Looks good',
    })
    request.flush(DECISION_RESPONSE)

    await expect(review).resolves.toMatchObject({ id: REVIEW_ID, decision: 'CHANGES_REQUESTED' })
  })

  it('approves without a message when none is given', async () => {
    const review = harness.repository.approve({
      id: RELEASE_ID,
      expectedUpdatedAt: EXPECTED_UPDATED_AT,
    })

    const request = harness.http.expectOne(`${RELEASES_BASE}/${RELEASE_ID}/approve`)
    expect(request.request.body).toEqual({ expectedUpdatedAt: '2026-09-14T13:00:00.000Z' })
    request.flush(DECISION_RESPONSE)

    await review
  })

  it('requests changes with the expected version and message', async () => {
    const review = harness.repository.requestChanges({
      id: RELEASE_ID,
      expectedUpdatedAt: EXPECTED_UPDATED_AT,
      message: 'Fix the cover',
    })

    const request = harness.http.expectOne(`${RELEASES_BASE}/${RELEASE_ID}/request-changes`)
    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({
      expectedUpdatedAt: '2026-09-14T13:00:00.000Z',
      message: 'Fix the cover',
    })
    request.flush(DECISION_RESPONSE)

    await expect(review).resolves.toMatchObject({ id: REVIEW_ID, message: 'Fix the cover' })
  })

  it.each([
    [400, 'invalid'],
    [404, 'not-found'],
    [409, 'stale'],
    [500, 'unknown'],
  ] as const)('maps a %i on a decision to the %s reason', async (status, reason) => {
    const review = harness.repository.requestChanges({
      id: RELEASE_ID,
      expectedUpdatedAt: EXPECTED_UPDATED_AT,
      message: 'Fix',
    })

    harness.http
      .expectOne(`${RELEASES_BASE}/${RELEASE_ID}/request-changes`)
      .flush(null, { status, statusText: 'Error' })

    await expect(review).rejects.toEqual(new ReleaseReviewError(reason))
  })

  it.each([
    ['retryPublishing', 'retry-publishing'],
    ['takeDown', 'unpublish'],
  ] as const)('%s posts an empty body to the encoded %s route', async (method, action) => {
    const done = harness.repository[method]('a/b')

    const request = harness.http.expectOne(`${RELEASES_BASE}/a%2Fb/${action}`)
    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({})
    request.flush(RETRIED_RESPONSE)

    await expect(done).resolves.toBeUndefined()
  })

  it('rejects a publication action whose response is not a release', async () => {
    const done = harness.repository.retryPublishing(RELEASE_ID)

    harness.http.expectOne(`${RELEASES_BASE}/${RELEASE_ID}/retry-publishing`).flush({ ok: true })

    await expect(done).rejects.not.toBeInstanceOf(ReleaseReviewError)
  })

  it('maps a 409 on a publication action to the stale reason', async () => {
    const done = harness.repository.takeDown(RELEASE_ID)

    harness.http
      .expectOne(`${RELEASES_BASE}/${RELEASE_ID}/unpublish`)
      .flush(null, { status: 409, statusText: 'Conflict' })

    await expect(done).rejects.toEqual(new ReleaseReviewError('stale'))
  })
})

describe('HttpReleaseReviewRepository non-HTTP failures', () => {
  it('reads only HTTP responses for a reason; anything else is unknown', async () => {
    const lookalike = { status: 409 }
    expect(lookalike).not.toBeInstanceOf(HttpErrorResponse)
    const repository = setUpFailingReleaseReviewRepository(lookalike)

    await expect(repository.takeDown(RELEASE_ID)).rejects.toEqual(new ReleaseReviewError('unknown'))
  })
})
