import { ResourceNotFoundError } from '@domain/shared'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  CHANGE_REQUEST_RESPONSE,
  CHANGES_BASE,
  REQUEST_ID,
  type ReleaseChangeHarness,
  setUpReleaseChangeRepository,
} from '@testing/http-release-change.repository'

const ROW_RESPONSE = {
  id: REQUEST_ID,
  releaseId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  releaseTitle: 'Night Drive',
  releaseCover: null,
  artistUsername: 'artist',
  changeCount: 2,
  pendingCount: 1,
  createdAt: '2026-09-14T12:00:00.000Z',
  closedAt: null,
}

describe('HttpReleaseChangeRepository reads', () => {
  let harness: ReleaseChangeHarness

  beforeEach(() => {
    harness = setUpReleaseChangeRepository()
  })

  afterEach(() => harness.http.verify())

  it('lists a page of change requests filtered by queue status', async () => {
    const page = harness.repository.list({ page: 2, limit: 10, status: 'OPEN' })

    const request = harness.http.expectOne((candidate) => candidate.url === CHANGES_BASE)
    expect(request.request.params.get('page')).toBe('2')
    expect(request.request.params.get('limit')).toBe('10')
    expect(request.request.params.get('status')).toBe('OPEN')
    request.flush({ data: [ROW_RESPONSE], total: 1, page: 2, limit: 10 })

    const result = await page
    expect(result.total).toBe(1)
    expect(result.items[0]).toMatchObject({ id: REQUEST_ID, releaseTitle: 'Night Drive' })
  })

  it('reads the open count from the stats route', async () => {
    const count = harness.repository.openCount()

    harness.http.expectOne(`${CHANGES_BASE}/stats`).flush({ open: 7 })

    await expect(count).resolves.toBe(7)
  })

  it('maps a 404 on the open count to ResourceNotFoundError', async () => {
    const count = harness.repository.openCount()

    harness.http
      .expectOne(`${CHANGES_BASE}/stats`)
      .flush(null, { status: 404, statusText: 'Not Found' })

    await expect(count).rejects.toBeInstanceOf(ResourceNotFoundError)
  })

  it('loads a change request by its encoded id and maps it', async () => {
    const detail = harness.repository.getById('a/b')

    harness.http.expectOne(`${CHANGES_BASE}/a%2Fb`).flush(CHANGE_REQUEST_RESPONSE)

    const result = await detail
    expect(result.id).toBe(REQUEST_ID)
    expect(result.release.title).toBe('Night Drive')
    expect(result.changes.map((change) => change.status)).toEqual(['PENDING'])
  })

  it('maps a 404 on load to ResourceNotFoundError and passes any other failure through', async () => {
    const missing = harness.repository.getById(REQUEST_ID)
    harness.http
      .expectOne(`${CHANGES_BASE}/${REQUEST_ID}`)
      .flush(null, { status: 404, statusText: 'Not Found' })
    await expect(missing).rejects.toBeInstanceOf(ResourceNotFoundError)

    const broken = harness.repository.getById(REQUEST_ID)
    harness.http
      .expectOne(`${CHANGES_BASE}/${REQUEST_ID}`)
      .flush(null, { status: 500, statusText: 'Server Error' })
    const error = await broken.catch((caught: unknown) => caught)
    expect(error).not.toBeInstanceOf(ResourceNotFoundError)
  })
})
