import { ReleaseReviewError } from '@domain/release-review'
import { throwError } from 'rxjs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  CHANGE_ID,
  CHANGE_REQUEST_RESPONSE,
  CHANGES_BASE,
  REQUEST_ID,
  type ReleaseChangeHarness,
  setUpReleaseChangeRepository,
} from '@testing/http-release-change.repository'

const DECIDE_URL = `${CHANGES_BASE}/${REQUEST_ID}/decide`
const DECISIONS = [{ changeId: CHANGE_ID, decision: 'APPROVE' as const }]

describe('HttpReleaseChangeRepository.decide', () => {
  let harness: ReleaseChangeHarness

  beforeEach(() => {
    harness = setUpReleaseChangeRepository()
  })

  afterEach(() => harness.http.verify())

  it('posts the decisions with the message and maps the updated request', async () => {
    const result = harness.repository.decide({
      id: REQUEST_ID,
      decisions: DECISIONS,
      message: 'Thanks',
    })

    const request = harness.http.expectOne(DECIDE_URL)
    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({ decisions: DECISIONS, message: 'Thanks' })
    request.flush(CHANGE_REQUEST_RESPONSE)

    await expect(result).resolves.toMatchObject({ id: REQUEST_ID, message: 'Fix the title' })
  })

  it('omits an empty message from the body', async () => {
    const result = harness.repository.decide({ id: REQUEST_ID, decisions: DECISIONS, message: '' })

    const request = harness.http.expectOne(DECIDE_URL)
    expect(request.request.body).toEqual({ decisions: DECISIONS })
    request.flush(CHANGE_REQUEST_RESPONSE)

    await result
  })

  it.each([
    [400, 'invalid'],
    [404, 'not-found'],
    [409, 'stale'],
    [500, 'unknown'],
  ] as const)('maps a %i on decide to the %s reason', async (status, reason) => {
    const result = harness.repository.decide({ id: REQUEST_ID, decisions: DECISIONS })

    harness.http.expectOne(DECIDE_URL).flush(null, { status, statusText: 'Error' })

    const error = await result.catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ReleaseReviewError)
    expect((error as ReleaseReviewError).reason).toBe(reason)
  })

  it('maps a failure that is not an HTTP response to unknown, whatever status it carries', async () => {
    const notHttp = Object.assign(new Error('interceptor failed'), { status: 409 })
    harness = setUpReleaseChangeRepository([() => throwError(() => notHttp)])

    const result = harness.repository.decide({ id: REQUEST_ID, decisions: DECISIONS })

    const error = await result.catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ReleaseReviewError)
    expect((error as ReleaseReviewError).reason).toBe('unknown')
  })
})
