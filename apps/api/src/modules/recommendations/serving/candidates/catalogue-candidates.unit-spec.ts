import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { SERVING_PARAMS } from '../serving-params'
import { loadCatalogueCandidates } from './catalogue-candidates'

const row = { trackId: 't1', artistId: 'a1', explicit: false, score: 3 }
const sqlOf = () => prismaMock.$queryRaw.mock.calls[0]?.[0] as unknown as Prisma.Sql

describe('loadCatalogueCandidates', () => {
  beforeEach(() => {
    resetPrismaMock()
    prismaMock.$queryRaw.mockResolvedValue([row] as never)
  })

  it('offers fresh releases from the last days as new releases', async () => {
    const candidates = await loadCatalogueCandidates(prismaMock, 'FRESH', 7)

    expect(candidates).toEqual([{ ...row, source: 'FRESH', reason: { kind: 'NEW_RELEASE' } }])
    expect(sqlOf().sql).toContain('"publishedAt" >= now() - make_interval')
    expect(sqlOf().values).toEqual([SERVING_PARAMS.freshWindowDays, 7])
  })

  it('offers the most popular tracks of any age as popular', async () => {
    const candidates = await loadCatalogueCandidates(prismaMock, 'POPULAR', 7)

    expect(candidates).toEqual([{ ...row, source: 'POPULAR', reason: { kind: 'POPULAR' } }])
    expect(sqlOf().sql).not.toContain('make_interval')
    expect(sqlOf().values).toEqual([7])
  })
})
