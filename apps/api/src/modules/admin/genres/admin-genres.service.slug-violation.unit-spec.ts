import { beforeEach, describe, expect, it } from '@jest/globals'
import { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildAdminGenre } from './__tests__/fixtures/admin-genres.fixtures'
import { AdminGenresService } from './admin-genres.service'
import { GenreSlugTakenException } from './errors'

/** Meta Prisma attaches to a known request error. */
type ErrorMeta = Record<string, unknown> | undefined

const knownError = (code: string, meta: ErrorMeta) =>
  new Prisma.PrismaClientKnownRequestError('Request failed', {
    code,
    clientVersion: 'test',
    ...(meta && { meta }),
  })

describe('AdminGenresService slug violations', () => {
  let service: AdminGenresService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new AdminGenresService(prisma)
    prisma.genre.findUnique.mockResolvedValue(buildAdminGenre() as never)
  })

  it('rethrows an error that is not a Prisma request error', async () => {
    const error = new Error('connection lost')
    prisma.genre.create.mockRejectedValue(error)

    await expect(service.create({ name: 'Pop', slug: 'pop' })).rejects.toBe(error)
  })

  it('rethrows a Prisma error other than a unique violation, even on the slug', async () => {
    const error = knownError('P2025', { target: ['slug'] })
    prisma.genre.update.mockRejectedValue(error)

    await expect(service.update('genre-1', { slug: 'pop' })).rejects.toBe(error)
  })

  it('rethrows a unique violation that carries no target', async () => {
    const error = knownError('P2002', undefined)
    prisma.genre.create.mockRejectedValue(error)

    await expect(service.create({ name: 'Pop', slug: 'pop' })).rejects.toBe(error)
  })

  it('rethrows a unique violation on another column', async () => {
    const error = knownError('P2002', { target: ['name'] })
    prisma.genre.create.mockRejectedValue(error)

    await expect(service.create({ name: 'Pop', slug: 'pop' })).rejects.toBe(error)
  })

  it('maps a violation whose target is the slug index name', async () => {
    prisma.genre.create.mockRejectedValue(knownError('P2002', { target: 'genres_slug_key' }))

    await expect(service.create({ name: 'Pop', slug: 'pop' })).rejects.toBeInstanceOf(
      GenreSlugTakenException,
    )
  })

  it('names the slug the update tried to take', async () => {
    prisma.genre.update.mockRejectedValue(knownError('P2002', { target: ['slug'] }))

    await expect(service.update('genre-1', { slug: 'taken-slug' })).rejects.toThrow('"taken-slug"')
  })
})
