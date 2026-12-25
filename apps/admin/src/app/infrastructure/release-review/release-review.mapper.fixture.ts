import type { ReleaseDetailDto, ReleaseReviewDto } from './release-review.dto'

export const RELEASE_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3311'
export const ARTIST_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3312'
export const TRACK_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3313'
export const CONTRIBUTOR_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3314'
export const REVIEW_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3315'

export const REVIEW_RESPONSE: ReleaseReviewDto = {
  id: REVIEW_ID,
  decision: 'CHANGES_REQUESTED',
  message: 'Fix the cover',
  createdAt: '2026-09-15T10:00:00.000Z',
  reviewerUsername: 'moderator',
}

/** A submission with every optional part filled, so each mapped field can be told apart. */
export const RELEASE_DETAIL_RESPONSE: ReleaseDetailDto = {
  id: RELEASE_ID,
  title: 'Night Drive',
  type: 'EP',
  status: 'SUBMITTED',
  cover: 'cover.jpg',
  submittedAt: '2026-09-14T12:00:00.000Z',
  updatedAt: '2026-09-14T13:00:00.000Z',
  artistId: ARTIST_ID,
  artistUsername: 'artist',
  trackCount: 1,
  upc: '123456789012',
  scheduledAt: '2026-10-01T00:00:00.000Z',
  rights: {
    masterOwnerType: 'OTHER',
    masterOwnerName: 'Neon Records',
    writersConfirmedAt: '2026-09-13T08:00:00.000Z',
    accuracyConfirmedAt: '2026-09-13T09:00:00.000Z',
  },
  tracks: [
    {
      id: TRACK_ID,
      title: 'Intro',
      duration: 184,
      isrc: 'USRC17607839',
      audioFileName: 'intro.wav',
      hasAudio: true,
    },
  ],
  contributors: [{ id: CONTRIBUTOR_ID, displayName: 'Ana', roles: ['PERFORMER', 'PRODUCER'] }],
  splits: [{ contributorId: CONTRIBUTOR_ID, rightType: 'RECORDING', shareBasisPoints: 10000 }],
  territories: ['UA', 'PL'],
  destinations: ['SPOTIFY', 'TIDAL'],
  readiness: {
    blockers: [{ code: 'COVER_MISSING' }],
    notices: [{ code: 'ISRC_MISSING' }],
  },
  reviews: [REVIEW_RESPONSE],
}
