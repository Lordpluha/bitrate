import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import { RELEASE_ERRORS } from './errors'
import { RELEASE_SUMMARY_SELECT } from './orm'
import { ReleaseCompilationService } from './release-compilation.service'

const OWNER = '019a0000-0000-7000-8000-000000000001'
const ID = '019a0000-0000-7000-8000-000000000002'
const A = '019a0000-0000-7000-8000-00000000000a'
const B = '019a0000-0000-7000-8000-00000000000b'
const C = '019a0000-0000-7000-8000-00000000000c'
const D = '019a0000-0000-7000-8000-00000000000d'
const VERSION = '2026-11-06T10:00:00.000Z'
const LOCKED_AT = new Date('2026-11-06T10:00:01.000Z')
const SUMMARY = { id: ID, type: 'COMPILATION' }
const tx = mockDeep<Prisma.TransactionClient>()

type Active = { sourceTrackId: string | null; position: number }

const active = (rows: Active[]) => tx.artistTrackDraft.findMany.mockResolvedValue(rows as never)
const ids = (n: number) =>
  Array.from({ length: n }, (_, i) => `019a0000-0000-7000-8000-${String(i).padStart(12, '0')}`)

describe('adding catalogue recordings to a compilation', () => {
  let service: ReleaseCompilationService
  beforeEach(() => {
    resetPrismaMock()
    mockReset(tx)
    prismaMock.$transaction.mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw new Error('Expected transaction')
      return await callback(tx)
    })
    tx.release.updateManyAndReturn.mockResolvedValue([
      { id: ID, type: 'SINGLE', updatedAt: LOCKED_AT },
    ] as never)
    tx.release.update.mockResolvedValue(SUMMARY as never)
    tx.releaseTrack.findMany.mockResolvedValue([])
    service = new ReleaseCompilationService(prismaMock)
  })

  const add = (trackIds: string[]) =>
    service.add(OWNER, ID, { expectedUpdatedAt: VERSION, trackIds })
  const sources = (trackIds: string[]) => {
    tx.track.count.mockResolvedValue(trackIds.length)
    tx.track.findMany.mockResolvedValue(
      trackIds.map((id) => ({ id, title: `title ${id}`, duration: id.length })) as never,
    )
  }

  it('appends references after the last position and converts the release', async () => {
    active([
      { sourceTrackId: A, position: 0 },
      { sourceTrackId: B, position: 3 },
    ])
    sources([D, C])
    await expect(add([C, D])).resolves.toEqual({ release: SUMMARY, trackIds: [C, D] })
    expect(tx.artistTrackDraft.findMany).toHaveBeenCalledWith({
      where: { releaseId: ID, deletedAt: null },
      select: { sourceTrackId: true, position: true },
    })
    expect(tx.track.findMany).toHaveBeenCalledWith({
      where: expect.objectContaining({ artistId: OWNER, id: { in: [C, D] } }),
      select: { id: true, title: true, duration: true },
    })
    expect(tx.releaseTrack.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ trackId: { in: [A, B, C, D] } }),
      }),
    )
    const created = tx.artistTrackDraft.create.mock.calls.map(([arg]) => arg.data)
    expect(created).toEqual([
      {
        ownerArtistId: OWNER,
        releaseId: ID,
        sourceTrackId: C,
        title: `title ${C}`,
        duration: C.length,
        status: 'READY',
        position: 4,
      },
      expect.objectContaining({ sourceTrackId: D, title: `title ${D}`, position: 5 }),
    ])
    expect(tx.release.update).toHaveBeenCalledWith({
      where: { id: ID },
      data: { type: 'COMPILATION', updatedAt: LOCKED_AT },
      select: RELEASE_SUMMARY_SELECT,
    })
  })

  it('starts an empty compilation at position 0', async () => {
    active([])
    sources([C])
    await add([C])
    expect(tx.artistTrackDraft.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sourceTrackId: C, position: 0 }),
    })
  })

  it('refuses a release that already holds an uploaded master', async () => {
    active([
      { sourceTrackId: A, position: 0 },
      { sourceTrackId: null, position: 1 },
    ])
    await expect(add([C])).rejects.toThrow(
      new ConflictException(RELEASE_ERRORS.COMPILATION_ONLY_CATALOGUE),
    )
    expect(tx.artistTrackDraft.create).not.toHaveBeenCalled()
  })

  it('accepts exactly 50 tracks and refuses the 51st', async () => {
    const existing = ids(49).map((sourceTrackId, position) => ({ sourceTrackId, position }))
    active(existing)
    sources([C])
    await expect(add([C])).resolves.toEqual({ release: SUMMARY, trackIds: [C] })
    await expect(add([C, D])).rejects.toThrow(
      new ConflictException(RELEASE_ERRORS.COMPILATION_LIMIT),
    )
  })

  it('refuses a recording already in the compilation', async () => {
    active([
      { sourceTrackId: A, position: 0 },
      { sourceTrackId: B, position: 1 },
    ])
    await expect(add([B])).rejects.toThrow(
      new ConflictException(RELEASE_ERRORS.COMPILATION_DUPLICATE),
    )
    expect(tx.artistTrackDraft.create).not.toHaveBeenCalled()
  })

  it('refuses when a locked source is no longer readable', async () => {
    active([])
    tx.track.count.mockResolvedValue(2)
    tx.track.findMany.mockResolvedValue([{ id: C, title: 'c', duration: 1 }] as never)
    await expect(add([C, D])).rejects.toThrow(
      new ConflictException(RELEASE_ERRORS.COMPILATION_SOURCE_UNAVAILABLE),
    )
    expect(tx.artistTrackDraft.create).not.toHaveBeenCalled()
    expect(tx.release.update).not.toHaveBeenCalled()
  })
})
