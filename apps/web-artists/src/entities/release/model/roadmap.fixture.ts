import type { I18n } from '@shared/i18n'
import { workspaceBody } from '../api/useReleaseWorkspace.fixture'
import {
  type ReleaseWorkspace,
  releaseWorkspaceSchema,
} from './workspace.schema'

type Blocker = ReleaseWorkspace['readiness']['blockers'][number]
type TrackDraft = ReleaseWorkspace['trackDrafts'][number]
type LinkedTrack = ReleaseWorkspace['tracks'][number]

const trackId = '7d4f8f1e-3a5b-4c6d-9e8f-0a1b2c3d4e5f'
const contributorId = '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f'

/** Translators that echo the key and values, so a test can read what was asked for. */
export const echoI18n: Pick<I18n, 't' | 'tp' | 'locale'> = {
  locale: 'en',
  t: (key, values) => (values ? `${key} ${JSON.stringify(values)}` : key),
  tp: ({ count, key }) => `${key}#${count}`,
}

export const blocker = {
  noTracks: { code: 'NO_TRACKS' },
  cover: { code: 'COVER_MISSING' },
  audio: { code: 'TRACK_AUDIO_MISSING', trackId },
  genres: { code: 'TRACK_GENRES_MISSING', trackId },
  owner: { code: 'MASTER_OWNER_MISSING' },
  roles: { code: 'CONTRIBUTOR_ROLES_MISSING', contributorId },
  splits: {
    code: 'SPLITS_INCOMPLETE',
    rightType: 'RECORDING',
    totalBasisPoints: 5000,
  },
} as const satisfies Record<string, Blocker>

const draft = (index: number): TrackDraft => ({
  id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  sourceTrackId: null,
  title: `Draft ${index}`,
  duration: 180,
  isDemo: false,
  isrc: null,
  hasAudio: true,
  genres: [],
  audioFileName: null,
  audioSizeBytes: null,
  waveform: [],
  version: 'ORIGINAL',
  status: 'READY',
})

const linked = (index: number): LinkedTrack => ({
  id: `00000000-0000-4000-9000-${String(index).padStart(12, '0')}`,
  title: `Track ${index}`,
  duration: 180,
  position: index + 1,
  isrc: null,
})

type ReleaseInput = {
  status?: ReleaseWorkspace['status']
  blockers?: Blocker[]
  drafts?: number
  tracks?: number
  scheduledAt?: string | null
  cover?: string | null
}

/** A release workspace with the given status, blockers and track counts. */
export function roadmapRelease({
  status = 'DRAFT',
  blockers = [],
  drafts = 1,
  tracks = 0,
  scheduledAt = null,
  cover = '/covers/night.jpg',
}: ReleaseInput = {}): ReleaseWorkspace {
  const base = releaseWorkspaceSchema.parse(workspaceBody(status))
  return {
    ...base,
    scheduledAt,
    cover,
    trackCount: Math.max(drafts, tracks),
    trackDrafts: Array.from({ length: drafts }, (_, index) => draft(index)),
    tracks: Array.from({ length: tracks }, (_, index) => linked(index)),
    readiness: { blockers, notices: [] },
  }
}
