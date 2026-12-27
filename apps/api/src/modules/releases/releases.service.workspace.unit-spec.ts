import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { ReleaseMasterOwner, ReleaseStatus } from '@prisma/client'
import { untypedSpy } from '@test/mocks'
import { RELEASE_ERRORS } from './errors'
import { releaseReadinessSelect, releaseWorkspaceSelect } from './orm'
import { readinessFromRecord, releaseReadiness } from './release-readiness'
import { createReleasesHarness, ID, OWNER, type ReleasesHarness } from './releases.service.fixtures'
import {
  AMBIENT,
  CONFIRMED_AT,
  HOUSE,
  PARTICIPANT,
  REVIEW,
  SOURCE,
  workspaceRecord,
} from './releases.service.workspace.fixtures'

jest.mock('./release-readiness', () => ({
  ...jest.requireActual<typeof import('./release-readiness')>('./release-readiness'),
  readinessFromRecord: jest.fn(),
  releaseReadiness: jest.fn(),
}))

const READINESS = { blockers: [], notices: [{ code: 'UPC_MISSING' }] }
const READINESS_RECORD = { status: ReleaseStatus.DRAFT }

describe('ReleasesService.workspace', () => {
  let h: ReleasesHarness

  const answer = (release: object | null, readiness: object | null = READINESS_RECORD) => {
    h.prisma.release.findFirst.mockImplementation(((args: { select: object }) =>
      Promise.resolve('owner' in args.select ? release : readiness)) as never)
  }

  beforeEach(() => {
    h = createReleasesHarness()
    jest
      .mocked(readinessFromRecord)
      .mockReset()
      .mockReturnValue({ tracks: [] } as never)
    jest
      .mocked(releaseReadiness)
      .mockReset()
      .mockReturnValue(READINESS as never)
    answer(workspaceRecord())
  })

  it('reads the owned release and its readiness', async () => {
    await h.service.workspace(OWNER, ID)

    const where = { id: ID, ownerArtistId: OWNER, deletedAt: null }
    expect(h.prisma.release.findFirst).toHaveBeenCalledWith({
      where,
      select: releaseWorkspaceSelect(OWNER),
    })
    expect(h.prisma.release.findFirst).toHaveBeenCalledWith({
      where,
      select: releaseReadinessSelect(OWNER),
    })
    expect(untypedSpy(readinessFromRecord)).toHaveBeenCalledWith(READINESS_RECORD)
  })

  it.each([
    ['the release', null, READINESS_RECORD],
    ['its readiness', workspaceRecord(), null],
  ])('reports a missing release when %s is not found', async (_label, release, readiness) => {
    answer(release, readiness)

    await expect(h.service.workspace(OWNER, ID)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
  })

  it('splits rights out of the summary and adds readiness and counts', async () => {
    const view = await h.service.workspace(OWNER, ID)

    expect(view).toMatchObject({
      id: ID,
      title: 'First light',
      rights: {
        masterOwnerType: ReleaseMasterOwner.ARTIST,
        masterOwnerName: null,
        writersConfirmedAt: CONFIRMED_AT,
        accuracyConfirmedAt: null,
      },
      readiness: READINESS,
      artistName: 'nova',
      latestReview: REVIEW,
      tracks: [{ id: 'track-1', title: 'Published', position: 1 }],
      participants: [PARTICIPANT],
      trackCount: 3,
      participantCount: 1,
      acceptsChanges: false,
      hasPendingChanges: false,
    })
    expect(view).not.toHaveProperty('masterOwnerType')
    expect(view).not.toHaveProperty('owner')
    expect(view).not.toHaveProperty('_count')
  })

  it('shows catalogue metadata and hides storage keys behind hasAudio', async () => {
    const { trackDrafts } = await h.service.workspace(OWNER, ID)

    expect(trackDrafts).toEqual([
      {
        id: 'draft-1',
        title: 'Own upload',
        sourceTrackId: null,
        hasAudio: true,
        genres: [AMBIENT],
      },
      {
        id: 'draft-2',
        title: 'Catalogue cut',
        duration: 200,
        isrc: 'USRC17600001',
        sourceTrackId: 'catalogue-1',
        hasAudio: true,
        genres: [HOUSE],
      },
      { id: 'draft-3', title: 'Waiting', sourceTrackId: null, hasAudio: false, genres: [] },
    ])
  })

  it('reports an unavailable catalogue source as missing audio', async () => {
    const draft = workspaceRecord().trackDrafts[1]
    answer(
      workspaceRecord({
        trackDrafts: [{ ...draft, sourceTrack: { ...SOURCE, deletedAt: CONFIRMED_AT } }],
      }),
    )

    const { trackDrafts } = await h.service.workspace(OWNER, ID)

    expect(trackDrafts[0]?.hasAudio).toBe(false)
  })

  it('counts published copies instead of drafts once they outnumber them', async () => {
    answer(workspaceRecord({ _count: { trackDrafts: 0, tracks: 4, contributors: 2, changes: 0 } }))

    await expect(h.service.workspace(OWNER, ID)).resolves.toMatchObject({ trackCount: 4 })
  })

  it('flags pending changes and an empty review history', async () => {
    answer(
      workspaceRecord({
        status: ReleaseStatus.RELEASED,
        reviews: [],
        _count: { trackDrafts: 1, tracks: 1, contributors: 1, changes: 1 },
      }),
    )

    await expect(h.service.workspace(OWNER, ID)).resolves.toMatchObject({
      latestReview: null,
      acceptsChanges: true,
      hasPendingChanges: true,
    })
  })
})
