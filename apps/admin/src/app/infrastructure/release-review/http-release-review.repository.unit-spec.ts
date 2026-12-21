import { ResourceNotFoundError } from '@domain/shared'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  RELEASES_BASE,
  type ReleaseReviewHarness,
  setUpReleaseReviewRepository,
} from './http-release-review.repository.fixture'
import { RELEASE_DETAIL_RESPONSE, RELEASE_ID } from './release-review.mapper.fixture'

describe('HttpReleaseReviewRepository reads', () => {
  let harness: ReleaseReviewHarness

  beforeEach(() => {
    harness = setUpReleaseReviewRepository()
  })

  afterEach(() => harness.http.verify())

  it('lists a page filtered by search text and queue status', async () => {
    const page = harness.repository.list({
      page: 2,
      limit: 10,
      filter: { query: 'night', status: 'PUBLISH_FAILED' },
    })

    const request = harness.http.expectOne((candidate) => candidate.url === RELEASES_BASE)
    expect(request.request.params.get('page')).toBe('2')
    expect(request.request.params.get('limit')).toBe('10')
    expect(request.request.params.get('q')).toBe('night')
    expect(request.request.params.get('status')).toBe('PUBLISH_FAILED')
    request.flush({ data: [RELEASE_DETAIL_RESPONSE], total: 1, page: 2, limit: 10 })

    const result = await page
    expect(result.total).toBe(1)
    expect(result.items[0]).toMatchObject({ id: RELEASE_ID, kind: 'EP', status: 'SUBMITTED' })
  })

  it('sends no status when the filter has none', async () => {
    const page = harness.repository.list({ page: 1, limit: 20, filter: {} })

    const request = harness.http.expectOne((candidate) => candidate.url === RELEASES_BASE)
    expect(request.request.params.has('status')).toBe(false)
    expect(request.request.params.has('q')).toBe(false)
    request.flush({ data: [], total: 0, page: 1, limit: 20 })

    await expect(page).resolves.toMatchObject({ items: [], total: 0 })
  })

  it('loads a submission by id and maps it', async () => {
    const detail = harness.repository.getById(RELEASE_ID)

    harness.http.expectOne(`${RELEASES_BASE}/${RELEASE_ID}`).flush(RELEASE_DETAIL_RESPONSE)

    const result = await detail
    expect(result.id).toBe(RELEASE_ID)
    expect(result.upc).toBe('123456789012')
    expect(result.blockerCodes).toEqual(['COVER_MISSING'])
  })

  it('maps a 404 on load to ResourceNotFoundError and passes any other failure through', async () => {
    const missing = harness.repository.getById(RELEASE_ID)
    harness.http
      .expectOne(`${RELEASES_BASE}/${RELEASE_ID}`)
      .flush(null, { status: 404, statusText: 'Not Found' })
    await expect(missing).rejects.toBeInstanceOf(ResourceNotFoundError)

    const broken = harness.repository.getById(RELEASE_ID)
    harness.http
      .expectOne(`${RELEASES_BASE}/${RELEASE_ID}`)
      .flush(null, { status: 500, statusText: 'Server Error' })
    await expect(broken).rejects.toMatchObject({ status: 500 })
  })

  it('builds the audio URL from encoded release and track ids', () => {
    expect(harness.repository.audioUrl('a/b', 't?1')).toBe(
      `${RELEASES_BASE}/a%2Fb/tracks/t%3F1/audio`,
    )
  })
})
