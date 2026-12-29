import { releaseId } from './useReleaseRights.fixture'

/** A workspace body as the API sends it, in the given release status. */
export function workspaceBody(status = 'DRAFT', id = releaseId) {
  return {
    id,
    title: 'Night Signal',
    type: 'SINGLE',
    status,
    upc: null,
    scheduledAt: null,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-02T10:00:00.000Z',
    artistName: 'Demo artist',
    cover: null,
    isDemo: false,
    trackCount: 0,
    participantCount: 0,
    trackDrafts: [],
    tracks: [],
    participants: [],
    submittedAt: null,
    rights: {
      masterOwnerType: null,
      masterOwnerName: null,
      writersConfirmedAt: null,
      accuracyConfirmedAt: null,
    },
    splits: [],
    readiness: { blockers: [], notices: [] },
    latestReview: null,
  }
}

/** A JSON-client answer with this status and body. */
export const answer = (status: number, data: unknown) => ({
  response: new Response(null, { status }),
  data,
})
