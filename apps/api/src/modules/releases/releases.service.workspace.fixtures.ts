import { ReleaseMasterOwner, ReleaseStatus } from '@prisma/client'
import { ID } from './releases.service.fixtures'

export const AMBIENT = { id: 'g-ambient', slug: 'ambient', name: 'Ambient' }
export const HOUSE = { id: 'g-house', slug: 'house', name: 'House' }
export const CONFIRMED_AT = new Date('2026-11-01T00:00:00.000Z')
export const REVIEW = { id: 'review-1', decision: 'CHANGES_REQUESTED' }
export const PARTICIPANT = { id: 'contributor-1', displayName: 'nova' }
export const SOURCE = {
  title: 'Catalogue cut',
  duration: 200,
  isrc: 'USRC17600001',
  publishedAt: new Date('2026-01-01T00:00:00.000Z'),
  deletedAt: null,
  moderationBlockedAt: null,
  processingStatus: 'READY',
  genres: [{ genre: HOUSE }],
}

/** A workspace row as Prisma returns it for `releaseWorkspaceSelect`. */
export function workspaceRecord(overrides: object = {}) {
  return {
    id: ID,
    title: 'First light',
    status: ReleaseStatus.DRAFT,
    isDemo: false,
    unpublishedBy: null,
    owner: { username: 'nova' },
    reviews: [REVIEW],
    contributors: [PARTICIPANT],
    trackDrafts: [
      {
        id: 'draft-1',
        title: 'Own upload',
        sourceTrackId: null,
        audioKey: 'audio/draft-1.wav',
        sourceTrack: null,
        genres: [{ genre: AMBIENT }],
      },
      {
        id: 'draft-2',
        title: 'Stale title',
        sourceTrackId: 'catalogue-1',
        audioKey: null,
        sourceTrack: SOURCE,
        genres: [{ genre: AMBIENT }],
      },
      {
        id: 'draft-3',
        title: 'Waiting',
        sourceTrackId: null,
        audioKey: null,
        sourceTrack: null,
        genres: [],
      },
    ],
    tracks: [{ position: 1, track: { id: 'track-1', title: 'Published' } }],
    _count: { trackDrafts: 3, tracks: 1, contributors: 1, changes: 0 },
    masterOwnerType: ReleaseMasterOwner.ARTIST,
    masterOwnerName: null,
    writersConfirmedAt: CONFIRMED_AT,
    accuracyConfirmedAt: null,
    ...overrides,
  }
}
