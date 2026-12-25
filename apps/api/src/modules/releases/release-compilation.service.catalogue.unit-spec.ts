import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { RELEASE_ERRORS } from './errors'
import { ReleaseCompilationService } from './release-compilation.service'

const OWNER = '019a0000-0000-7000-8000-000000000001'
const ID = '019a0000-0000-7000-8000-000000000002'
const TRACK = { id: 't1', title: 'Song', duration: 180, isrc: null, cover: null }

describe('compilation catalogue', () => {
  let service: ReleaseCompilationService
  beforeEach(() => {
    resetPrismaMock()
    prismaMock.release.findFirst.mockResolvedValue({ id: ID } as never)
    prismaMock.track.findMany.mockResolvedValue([TRACK] as never)
    service = new ReleaseCompilationService(prismaMock)
  })

  it('returns 404 for a release the artist does not own', async () => {
    prismaMock.release.findFirst.mockResolvedValue(null)
    await expect(service.catalogue(OWNER, ID, { page: 1 })).rejects.toThrow(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
    expect(prismaMock.release.findFirst).toHaveBeenCalledWith({
      where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
      select: { id: true },
    })
    expect(prismaMock.track.findMany).not.toHaveBeenCalled()
  })

  it('lists own sources not yet in this compilation, ordered and paged', async () => {
    prismaMock.track.count.mockResolvedValue(45)
    await expect(service.catalogue(OWNER, ID, { page: 2 })).resolves.toEqual({
      data: [TRACK],
      total: 45,
      page: 2,
      limit: 20,
    })
    const where = expect.objectContaining({
      artistId: OWNER,
      compilationDrafts: { none: { releaseId: ID, deletedAt: null } },
    })
    expect(prismaMock.track.count).toHaveBeenCalledWith({ where })
    expect(prismaMock.track.findMany).toHaveBeenCalledWith({
      where,
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      skip: 20,
      take: 20,
      select: { id: true, title: true, duration: true, isrc: true, cover: true },
    })
    const query = prismaMock.track.findMany.mock.calls[0]?.[0]
    expect(query?.where).not.toHaveProperty('title')
  })

  it('filters by title case-insensitively when searching', async () => {
    prismaMock.track.count.mockResolvedValue(1)
    await service.catalogue(OWNER, ID, { page: 1, search: 'so' })
    expect(prismaMock.track.count).toHaveBeenCalledWith({
      where: expect.objectContaining({ title: { contains: 'so', mode: 'insensitive' } }),
    })
  })

  it('clamps a page past the end to the last page', async () => {
    prismaMock.track.count.mockResolvedValue(45)
    const result = await service.catalogue(OWNER, ID, { page: 10 })
    expect(result.page).toBe(3)
    expect(prismaMock.track.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 40 }))
  })

  it('serves page 1 of an empty catalogue', async () => {
    prismaMock.track.count.mockResolvedValue(0)
    const result = await service.catalogue(OWNER, ID, { page: 5 })
    expect(result.page).toBe(1)
    expect(prismaMock.track.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0 }))
  })
})
