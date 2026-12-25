/** A workspace body as the API sends it, with nothing added yet. */
export function workspace() {
  return {
    id: '019a0000-0000-7000-8000-000000000301',
    title: 'Night Signal',
    type: 'SINGLE',
    status: 'DRAFT',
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

export const trackDraft = {
  id: '019a0000-0000-7000-8000-000000000311',
  sourceTrackId: null,
  title: 'Intro',
  duration: 180,
  isDemo: false,
  isrc: null,
  hasAudio: true,
  genres: [],
  audioFileName: 'intro.wav',
  audioSizeBytes: 1024,
  waveform: [0, 0.5, 1],
  version: 'ORIGINAL',
  status: 'READY',
}

export const track = {
  id: '019a0000-0000-7000-8000-000000000321',
  title: 'Intro',
  duration: 180,
  position: 1,
  isrc: 'USRC17607839',
}

export const participant = {
  id: '019a0000-0000-7000-8000-000000000331',
  displayName: 'Mira',
  roles: ['PERFORMER', 'PRODUCER'],
}

export const split = {
  contributorId: participant.id,
  rightType: 'RECORDING',
  shareBasisPoints: 5000,
}

export const OFFSET_TIME = '2026-01-01T12:00:00+02:00'
