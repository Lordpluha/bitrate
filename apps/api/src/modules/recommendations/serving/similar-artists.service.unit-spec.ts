import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { SimilarArtistsService } from './similar-artists.service'

const sqlOf = () => prismaMock.$queryRaw.mock.calls[0]?.[0] as unknown as Prisma.Sql

describe('SimilarArtistsService', () => {
  let service: SimilarArtistsService

  beforeEach(() => {
    resetPrismaMock()
    service = new SimilarArtistsService(prismaMock)
  })

  it('returns the closest artists in the order the query ranks them', async () => {
    prismaMock.$queryRaw.mockResolvedValue([{ id: 'a2' }, { id: 'a3' }] as never)

    await expect(service.closestArtistIds('a1', 6)).resolves.toEqual(['a2', 'a3'])
  })

  it('ranks by summed similarity, leaves the artist out and applies the limit', async () => {
    prismaMock.$queryRaw.mockResolvedValue([] as never)

    await service.closestArtistIds('a1', 6)

    const sql = sqlOf()
    expect(sql.values).toEqual(['a1', 'a1', 6])
    expect(sql.sql).toContain('t."artistId" <> ')
    expect(sql.sql).toContain('a."deletedAt" IS NULL')
    expect(sql.sql).toContain('ORDER BY SUM(ts.score) DESC, t."artistId"')
  })

  it('has nothing to offer for an artist without neighbours', async () => {
    prismaMock.$queryRaw.mockResolvedValue([] as never)

    await expect(service.closestArtistIds('a1', 6)).resolves.toEqual([])
  })
})
