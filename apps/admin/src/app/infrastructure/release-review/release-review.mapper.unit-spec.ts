import { describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../http/api.config'
import {
  toReleaseSubmission,
  toReleaseSubmissionDetail,
  toSubmissionReview,
  toWireQueueStatus,
} from './release-review.mapper'
import {
  ARTIST_ID,
  CONTRIBUTOR_ID,
  RELEASE_DETAIL_RESPONSE,
  RELEASE_ID,
  REVIEW_ID,
  REVIEW_RESPONSE,
  TRACK_ID,
} from './release-review.mapper.fixture'

const COVER_URL = `${API_BASE_URL}/static/releases/covers/cover.jpg`

describe('toWireQueueStatus', () => {
  it.each([
    'SUBMITTED',
    'READY',
    'REJECTED',
    'PUBLISHING',
    'PUBLISH_FAILED',
    'RELEASED',
    'ALL',
  ] as const)('sends the %s queue as the same wire value', (status) => {
    expect(toWireQueueStatus(status)).toBe(status)
  })
})

describe('toReleaseSubmission', () => {
  it('maps a queue row into the domain with dates and the cover URL', () => {
    expect(toReleaseSubmission(RELEASE_DETAIL_RESPONSE)).toEqual({
      id: RELEASE_ID,
      title: 'Night Drive',
      kind: 'EP',
      status: 'SUBMITTED',
      coverUrl: COVER_URL,
      submittedAt: new Date('2026-09-14T12:00:00.000Z'),
      updatedAt: new Date('2026-09-14T13:00:00.000Z'),
      artistId: ARTIST_ID,
      artistUsername: 'artist',
      trackCount: 1,
    })
  })

  it('keeps an unsubmitted row without a submission date or cover', () => {
    const row = toReleaseSubmission({ ...RELEASE_DETAIL_RESPONSE, submittedAt: null, cover: null })

    expect(row.submittedAt).toBeNull()
    expect(row.coverUrl).toBeNull()
  })
})

describe('toSubmissionReview', () => {
  it('maps a review with its decision and date', () => {
    expect(toSubmissionReview(REVIEW_RESPONSE)).toEqual({
      id: REVIEW_ID,
      decision: 'CHANGES_REQUESTED',
      message: 'Fix the cover',
      createdAt: new Date('2026-09-15T10:00:00.000Z'),
      reviewerUsername: 'moderator',
    })
  })
})

describe('toReleaseSubmissionDetail', () => {
  it('maps every part a reviewer reads', () => {
    expect(toReleaseSubmissionDetail(RELEASE_DETAIL_RESPONSE)).toEqual({
      ...toReleaseSubmission(RELEASE_DETAIL_RESPONSE),
      upc: '123456789012',
      scheduledAt: new Date('2026-10-01T00:00:00.000Z'),
      masterOwnerType: 'OTHER',
      masterOwnerName: 'Neon Records',
      writersConfirmedAt: new Date('2026-09-13T08:00:00.000Z'),
      accuracyConfirmedAt: new Date('2026-09-13T09:00:00.000Z'),
      tracks: [
        {
          id: TRACK_ID,
          title: 'Intro',
          durationSeconds: 184,
          isrc: 'USRC17607839',
          audioFileName: 'intro.wav',
          hasAudio: true,
        },
      ],
      contributors: [{ id: CONTRIBUTOR_ID, displayName: 'Ana', roles: ['PERFORMER', 'PRODUCER'] }],
      splits: [{ contributorId: CONTRIBUTOR_ID, rightType: 'RECORDING', shareBasisPoints: 10000 }],
      territories: ['UA', 'PL'],
      destinations: ['SPOTIFY', 'TIDAL'],
      blockerCodes: ['COVER_MISSING'],
      noticeCodes: ['ISRC_MISSING'],
      reviews: [toSubmissionReview(REVIEW_RESPONSE)],
    })
  })

  it('reads unset schedule and confirmation dates as null', () => {
    const detail = toReleaseSubmissionDetail({
      ...RELEASE_DETAIL_RESPONSE,
      scheduledAt: null,
      rights: {
        masterOwnerType: null,
        masterOwnerName: null,
        writersConfirmedAt: null,
        accuracyConfirmedAt: null,
      },
    })

    expect(detail.scheduledAt).toBeNull()
    expect(detail.writersConfirmedAt).toBeNull()
    expect(detail.accuracyConfirmedAt).toBeNull()
  })
})
