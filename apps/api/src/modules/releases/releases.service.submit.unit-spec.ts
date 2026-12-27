import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common'
import { AlbumType, ReleaseStatus } from '@prisma/client'
import { untypedSpy } from '@test/mocks'
import { lockCompilationSources } from './compilation-source'
import { RELEASE_ERRORS } from './errors'
import { RELEASE_SUMMARY_SELECT, releaseReadinessSelect } from './orm'
import { readinessFromRecord, releaseReadiness } from './release-readiness'
import {
  createReleasesHarness,
  ID,
  OWNER,
  type ReleasesHarness,
  VERSION,
} from './releases.service.fixtures'

jest.mock('./compilation-source', () => ({
  ...jest.requireActual<typeof import('./compilation-source')>('./compilation-source'),
  lockCompilationSources: jest.fn(),
}))
jest.mock('./release-readiness', () => ({
  ...jest.requireActual<typeof import('./release-readiness')>('./release-readiness'),
  readinessFromRecord: jest.fn(),
  releaseReadiness: jest.fn(),
}))

const NOW = new Date('2026-11-10T12:00:00.000Z')
const RECORD = { status: ReleaseStatus.DRAFT, updatedAt: new Date(VERSION) }
const READINESS_INPUT = { tracks: [] }
const BLOCKER = { code: 'COVER_MISSING' }

describe('ReleasesService.submit', () => {
  let h: ReleasesHarness

  const submit = () => h.service.submit(OWNER, ID, { reviewed: true, expectedUpdatedAt: VERSION })
  const submittedAs = (type: AlbumType) =>
    h.tx.release.updateManyAndReturn.mockResolvedValue([{ id: ID, type }] as never)

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    h = createReleasesHarness()
    jest.mocked(lockCompilationSources).mockReset()
    jest
      .mocked(readinessFromRecord)
      .mockReset()
      .mockReturnValue(READINESS_INPUT as never)
    jest.mocked(releaseReadiness).mockReset().mockReturnValue({ blockers: [], notices: [] })
    h.tx.release.findFirst.mockResolvedValue(RECORD as never)
    submittedAs(AlbumType.SINGLE)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('checks the owned release and submits it with the accuracy confirmation', async () => {
    await expect(submit()).resolves.toEqual({ id: ID, type: AlbumType.SINGLE })

    expect(h.tx.release.findFirst).toHaveBeenCalledWith({
      where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
      select: releaseReadinessSelect(OWNER),
    })
    expect(untypedSpy(readinessFromRecord)).toHaveBeenCalledWith(RECORD)
    expect(untypedSpy(releaseReadiness)).toHaveBeenCalledWith(READINESS_INPUT)
    expect(h.tx.release.updateManyAndReturn).toHaveBeenCalledWith({
      where: {
        id: ID,
        ownerArtistId: OWNER,
        deletedAt: null,
        status: ReleaseStatus.DRAFT,
        updatedAt: new Date(VERSION),
      },
      data: { status: ReleaseStatus.SUBMITTED, submittedAt: NOW, accuracyConfirmedAt: NOW },
      select: RELEASE_SUMMARY_SELECT,
    })
    expect(h.tx.artistTrackDraft.findMany).not.toHaveBeenCalled()
    expect(lockCompilationSources).not.toHaveBeenCalled()
  })

  it('reports a missing release as not found', async () => {
    h.tx.release.findFirst.mockResolvedValue(null)

    await expect(submit()).rejects.toEqual(new NotFoundException(RELEASE_ERRORS.NOT_FOUND))
    expect(h.tx.release.updateManyAndReturn).not.toHaveBeenCalled()
  })

  it.each([
    ['is no longer a draft', { ...RECORD, status: ReleaseStatus.SUBMITTED }],
    ['changed since it was read', { ...RECORD, updatedAt: new Date('2026-11-09T10:00:05.000Z') }],
  ])('rejects a release that %s', async (_label, record) => {
    h.tx.release.findFirst.mockResolvedValue(record as never)

    await expect(submit()).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGED_OR_NOT_DRAFT),
    )
    expect(h.tx.release.updateManyAndReturn).not.toHaveBeenCalled()
  })

  it('lists the unresolved blockers instead of submitting', async () => {
    jest.mocked(releaseReadiness).mockReturnValue({ blockers: [BLOCKER], notices: [] } as never)

    await expect(submit()).rejects.toEqual(
      new UnprocessableEntityException({
        message: RELEASE_ERRORS.BLOCKERS_UNRESOLVED,
        blockers: [BLOCKER],
      }),
    )
    expect(h.tx.release.updateManyAndReturn).not.toHaveBeenCalled()
  })

  it('reports a release that changed during submission as a conflict', async () => {
    h.tx.release.updateManyAndReturn.mockResolvedValue([] as never)

    await expect(submit()).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGED_OR_NOT_DRAFT),
    )
  })

  it('locks the catalogue sources of a submitted compilation', async () => {
    submittedAs(AlbumType.COMPILATION)
    h.tx.artistTrackDraft.findMany.mockResolvedValue([
      { sourceTrackId: 'catalogue-1' },
      { sourceTrackId: null },
      { sourceTrackId: 'catalogue-2' },
    ] as never)

    await expect(submit()).resolves.toEqual({ id: ID, type: AlbumType.COMPILATION })

    expect(h.tx.artistTrackDraft.findMany).toHaveBeenCalledWith({
      where: { releaseId: ID, deletedAt: null, sourceTrackId: { not: null } },
      select: { sourceTrackId: true },
    })
    expect(untypedSpy(lockCompilationSources)).toHaveBeenCalledWith(h.tx, OWNER, [
      'catalogue-1',
      'catalogue-2',
    ])
  })
})
