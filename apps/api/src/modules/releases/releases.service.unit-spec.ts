import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { AlbumType, ReleaseMasterOwner, ReleaseStatus } from '@prisma/client'
import { untypedSpy } from '@test/mocks'
import { RELEASE_ERRORS } from './errors'
import { RELEASE_SUMMARY_SELECT } from './orm'
import { creditArtistAlone } from './release-solo-credit'
import {
  createReleasesHarness,
  ID,
  OWNER,
  type ReleasesHarness,
  VERSION,
} from './releases.service.fixtures'

jest.mock('./release-solo-credit', () => ({ creditArtistAlone: jest.fn() }))

const ARTIST = { id: OWNER, username: 'nova' }
const SUMMARY = { id: ID, title: 'First light' }

describe('ReleasesService.createDraft', () => {
  let h: ReleasesHarness

  beforeEach(() => {
    h = createReleasesHarness()
    jest.mocked(creditArtistAlone).mockReset()
    h.tx.release.create.mockResolvedValue(SUMMARY as never)
  })

  it('creates an artist-owned single draft, credits the artist alone and returns it', async () => {
    const result = await h.service.createDraft(ARTIST, { title: 'First light' } as never)

    expect(result).toBe(SUMMARY)
    expect(h.tx.release.create).toHaveBeenCalledWith({
      data: {
        ownerArtistId: OWNER,
        title: 'First light',
        type: AlbumType.SINGLE,
        status: ReleaseStatus.DRAFT,
        masterOwnerType: ReleaseMasterOwner.ARTIST,
      },
      select: RELEASE_SUMMARY_SELECT,
    })
    expect(untypedSpy(creditArtistAlone)).toHaveBeenCalledWith(h.tx, ID, ARTIST)
  })

  it('keeps a requested compilation format', async () => {
    await h.service.createDraft(ARTIST, {
      title: 'Best of',
      type: AlbumType.COMPILATION,
    } as never)

    expect(h.tx.release.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ type: AlbumType.COMPILATION }) }),
    )
  })

  it('derives a single for any other requested format', async () => {
    await h.service.createDraft(ARTIST, { title: 'Big one', type: AlbumType.ALBUM } as never)

    expect(h.tx.release.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ type: AlbumType.SINGLE }) }),
    )
  })
})

describe('ReleasesService.findAll', () => {
  it('pages the artist live releases newest first with the total', async () => {
    const h = createReleasesHarness()
    h.prisma.release.findMany.mockResolvedValue([SUMMARY] as never)
    h.prisma.release.count.mockResolvedValue(21)

    const result = await h.service.findAll(OWNER, { page: 2, limit: 10 })

    expect(result).toEqual({ data: [SUMMARY], total: 21, page: 2, limit: 10 })
    const where = { ownerArtistId: OWNER, deletedAt: null }
    expect(h.prisma.release.findMany).toHaveBeenCalledWith({
      where,
      select: RELEASE_SUMMARY_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: 10,
      take: 10,
    })
    expect(h.prisma.release.count).toHaveBeenCalledWith({ where })
  })
})

describe('ReleasesService.findOne', () => {
  it('returns an owned live release', async () => {
    const h = createReleasesHarness()
    h.prisma.release.findFirst.mockResolvedValue(SUMMARY as never)

    await expect(h.service.findOne(OWNER, ID)).resolves.toBe(SUMMARY)
    expect(h.prisma.release.findFirst).toHaveBeenCalledWith({
      where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
      select: RELEASE_SUMMARY_SELECT,
    })
  })

  it('rejects a release the artist cannot see', async () => {
    const h = createReleasesHarness()
    h.prisma.release.findFirst.mockResolvedValue(null)

    await expect(h.service.findOne(OWNER, ID)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
  })
})

describe.each([
  ['withdraw', ReleaseStatus.SUBMITTED, RELEASE_ERRORS.CHANGED_OR_NOT_SUBMITTED],
  ['revise', ReleaseStatus.REJECTED, RELEASE_ERRORS.CHANGED_OR_NOT_REJECTED],
] as const)('ReleasesService.%s', (method, from, conflict) => {
  let h: ReleasesHarness
  const run = () => h.service[method](OWNER, ID, { expectedUpdatedAt: VERSION })

  beforeEach(() => {
    h = createReleasesHarness()
  })

  it(`moves an unchanged ${from} release back to draft`, async () => {
    h.prisma.release.updateManyAndReturn.mockResolvedValue([SUMMARY] as never)

    await expect(run()).resolves.toBe(SUMMARY)
    expect(h.prisma.release.updateManyAndReturn).toHaveBeenCalledWith({
      where: {
        id: ID,
        ownerArtistId: OWNER,
        deletedAt: null,
        status: from,
        updatedAt: new Date(VERSION),
      },
      data: { status: ReleaseStatus.DRAFT, submittedAt: null },
      select: RELEASE_SUMMARY_SELECT,
    })
    expect(h.prisma.release.findFirst).not.toHaveBeenCalled()
  })

  it('reports a conflict when the visible release changed or moved on', async () => {
    h.prisma.release.updateManyAndReturn.mockResolvedValue([] as never)
    h.prisma.release.findFirst.mockResolvedValue(SUMMARY as never)

    await expect(run()).rejects.toEqual(new ConflictException(conflict))
  })

  it('reports a missing release as not found', async () => {
    h.prisma.release.updateManyAndReturn.mockResolvedValue([] as never)
    h.prisma.release.findFirst.mockResolvedValue(null)

    await expect(run()).rejects.toEqual(new NotFoundException(RELEASE_ERRORS.NOT_FOUND))
  })
})
