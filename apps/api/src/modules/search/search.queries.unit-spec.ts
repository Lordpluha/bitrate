import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { countType, searchType } from './search.queries'
import type { SearchResult, SearchType } from './search.types'

/** The SQL text sent to the database by the most recent raw query. */
const lastSql = (prisma: PrismaMock) => {
  const sql = prisma.queryRaw.mock.calls.at(-1)?.[0] as Prisma.Sql
  return sql.sql.replace(/\s+/g, ' ')
}

/** Which tables each bucket must read from. */
const EXPECTED_FROM: Record<SearchType, string[]> = {
  tracks: ['FROM "Track" t JOIN "Artist" a'],
  artists: ['FROM "Artist" a', 'a."deletedAt" IS NULL'],
  albums: ['FROM "Album" al JOIN "Artist" a', 'al."publishedAt" IS NOT NULL'],
  playlists: ['FROM "Playlist" p', 'p."isPublic" = true'],
}

const TYPES: SearchType[] = ['tracks', 'artists', 'albums', 'playlists']

describe('countType', () => {
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
  })

  it.each(TYPES)('counts %s over its own table and returns the count', async (type) => {
    prisma.queryRaw.mockResolvedValue([{ count: 7 }])

    await expect(countType(prisma, type, 'nova', {})).resolves.toBe(7)
    expect(lastSql(prisma)).toContain('COUNT(*)')
    for (const fragment of EXPECTED_FROM[type]) expect(lastSql(prisma)).toContain(fragment)
  })

  it('returns 0 when the count query yields no row', async () => {
    prisma.queryRaw.mockResolvedValue([])

    await expect(countType(prisma, 'albums', 'nova', {})).resolves.toBe(0)
  })
})

describe('searchType', () => {
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
  })

  it.each(TYPES)('lists one ranked page of %s from its own table', async (type) => {
    const row: SearchResult = {
      id: 'id-1',
      title: 'Nova',
      subtitle: null,
      image: null,
      type,
      rank: 0.5,
      artistId: null,
      ownerId: null,
    }
    prisma.queryRaw.mockResolvedValue([row])

    const rows = await searchType(type, {
      prisma,
      query: 'nova',
      limit: 5,
      offset: 10,
      filters: {},
    })

    expect(rows).toEqual([row])
    expect(lastSql(prisma)).toContain(`'${type}' AS type`)
    for (const fragment of EXPECTED_FROM[type]) expect(lastSql(prisma)).toContain(fragment)
    const sql = prisma.queryRaw.mock.calls.at(-1)?.[0] as Prisma.Sql
    expect(sql.values.slice(-2)).toEqual([5, 10])
  })

  it('joins the playlist owner so the result can name them', async () => {
    prisma.queryRaw.mockResolvedValue([])

    await searchType('playlists', { prisma, query: 'x', limit: 1, offset: 0, filters: {} })

    expect(lastSql(prisma)).toContain('JOIN "User" u ON u.id = p."userId"')
  })
})
