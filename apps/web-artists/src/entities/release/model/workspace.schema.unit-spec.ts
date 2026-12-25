import { describe, expect, it } from 'vitest'
import { releaseWorkspaceSchema } from './workspace.schema'
import {
  OFFSET_TIME,
  participant,
  split,
  track,
  trackDraft,
  workspace,
} from './workspace.schema.fixture'

const parse = (overrides: Record<string, unknown>) =>
  releaseWorkspaceSchema.safeParse({ ...workspace(), ...overrides })

const review = {
  decision: 'CHANGES_REQUESTED',
  message: 'Please **fix** the cover.',
  createdAt: OFFSET_TIME,
}

describe('releaseWorkspaceSchema defaults', () => {
  it('offers no changes when an older API omits the change flags', () => {
    const parsed = releaseWorkspaceSchema.parse(workspace())
    expect(parsed.acceptsChanges).toBe(false)
    expect(parsed.hasPendingChanges).toBe(false)
    expect(parsed.unpublishedBy).toBeNull()
    expect(parsed.albumId).toBeNull()
  })

  it('gives a draft without genres or waveform empty lists', () => {
    const { genres: _g, waveform: _w, ...bare } = trackDraft
    const parsed = releaseWorkspaceSchema.parse({
      ...workspace(),
      trackCount: 1,
      trackDrafts: [bare],
    })
    expect(parsed.trackDrafts[0]?.genres).toEqual([])
    expect(parsed.trackDrafts[0]?.waveform).toEqual([])
  })
})

describe('releaseWorkspaceSchema fields', () => {
  it('keeps every listed track, draft, participant, split and review', () => {
    const body = {
      ...workspace(),
      trackCount: 1,
      participantCount: 1,
      trackDrafts: [trackDraft],
      tracks: [track],
      participants: [participant],
      splits: [split],
      submittedAt: OFFSET_TIME,
      unpublishedBy: 'ARTIST',
      rights: {
        masterOwnerType: 'ARTIST',
        masterOwnerName: 'Mira',
        writersConfirmedAt: OFFSET_TIME,
        accuracyConfirmedAt: OFFSET_TIME,
      },
      readiness: {
        blockers: [{ code: 'COVER_MISSING' }],
        notices: [{ code: 'UPC_MISSING' }],
      },
      latestReview: review,
    }
    expect(releaseWorkspaceSchema.parse(body)).toMatchObject(body)
  })

  it.each(['PERFORMER', 'PRODUCER', 'COMPOSER', 'LYRICIST', 'OTHER'])(
    'accepts a participant credited as %s',
    (role) => {
      expect(
        parse({
          participantCount: 1,
          participants: [{ ...participant, roles: [role] }],
        }).success,
      ).toBe(true)
    },
  )

  it.each(['ARTIST', 'ADMIN'])('accepts a takedown by %s', (unpublishedBy) => {
    expect(parse({ unpublishedBy }).success).toBe(true)
  })

  it.each(['APPROVED', 'CHANGES_REQUESTED'])(
    'accepts a %s review',
    (decision) => {
      expect(parse({ latestReview: { ...review, decision } }).success).toBe(
        true,
      )
    },
  )

  it('refuses a review date without a time of day', () => {
    expect(
      parse({ latestReview: { ...review, createdAt: '2026-01-01' } }).success,
    ).toBe(false)
  })
})

describe('releaseWorkspaceSchema ranges', () => {
  const withWaveform = (waveform: number[]) =>
    parse({ trackCount: 1, trackDrafts: [{ ...trackDraft, waveform }] }).success

  it('accepts a short waveform between silence and full scale', () => {
    expect(withWaveform([0, 0.25, 1])).toBe(true)
  })

  it.each([[[-0.1]], [[1.1]]])('refuses waveform %j', (waveform) => {
    expect(withWaveform(waveform)).toBe(false)
  })

  it('refuses a waveform longer than 400 points', () => {
    expect(withWaveform(Array.from({ length: 401 }, () => 0.5))).toBe(false)
  })

  it.each([1, 5000, 10_000])('accepts a share of %i basis points', (share) => {
    expect(
      parse({ splits: [{ ...split, shareBasisPoints: share }] }).success,
    ).toBe(true)
  })

  it.each([0, 10_001])('refuses a share of %i basis points', (share) => {
    expect(
      parse({ splits: [{ ...split, shareBasisPoints: share }] }).success,
    ).toBe(false)
  })
})
