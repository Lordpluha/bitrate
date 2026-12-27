import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildAdminGenre } from './__tests__/fixtures/admin-genres.fixtures'
import { AdminGenresService } from './admin-genres.service'
import { GenreInUseException } from './errors'
import { ADMIN_GENRE_SELECT } from './orm'

describe('AdminGenresService queries', () => {
  let service: AdminGenresService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new AdminGenresService(prisma)
  })

  describe('findAll', () => {
    it('searches name and slug case-insensitively, counting with the same filter', async () => {
      prisma.genre.findMany.mockResolvedValue([] as never)
      prisma.genre.count.mockResolvedValue(0)

      await service.findAll({ q: 'syn' })

      const where = {
        OR: [
          { name: { contains: 'syn', mode: 'insensitive' as const } },
          { slug: { contains: 'syn', mode: 'insensitive' as const } },
        ],
      }
      expect(prisma.genre.findMany.mock.calls[0]?.[0]?.where).toEqual(where)
      expect(prisma.genre.count).toHaveBeenCalledWith({ where })
    })

    it('sorts by the requested field and direction', async () => {
      prisma.genre.findMany.mockResolvedValue([] as never)
      prisma.genre.count.mockResolvedValue(0)

      await service.findAll({ sort: 'slug', order: 'desc' })

      expect(prisma.genre.findMany.mock.calls[0]?.[0]?.orderBy).toEqual([
        { slug: 'desc' },
        { id: 'desc' },
      ])
    })
  })

  it('findById looks the genre up by id with its counts', async () => {
    prisma.genre.findUnique.mockResolvedValue(buildAdminGenre() as never)

    await service.findById('genre-7')

    expect(prisma.genre.findUnique).toHaveBeenCalledWith({
      where: { id: 'genre-7' },
      select: ADMIN_GENRE_SELECT,
    })
  })

  it('create omits description and colour that were not given', async () => {
    prisma.genre.create.mockResolvedValue(buildAdminGenre() as never)

    await service.create({ name: 'Pop', slug: 'pop' })

    const data = prisma.genre.create.mock.calls[0]?.[0]?.data
    expect(Object.keys(data ?? {}).sort()).toEqual(['name', 'slug'])
  })

  describe('update', () => {
    beforeEach(() => {
      prisma.genre.findUnique.mockResolvedValue(buildAdminGenre() as never)
      prisma.genre.update.mockResolvedValue(buildAdminGenre() as never)
    })

    it('checks and updates the genre by id', async () => {
      await service.update('genre-7', { name: 'Pop' })

      expect(prisma.genre.findUnique).toHaveBeenCalledWith({
        where: { id: 'genre-7' },
        select: { id: true },
      })
      expect(prisma.genre.update.mock.calls[0]?.[0]?.where).toEqual({ id: 'genre-7' })
    })

    it('writes every given field', async () => {
      const dto = { name: 'Pop', slug: 'pop', description: 'Hits', color: '#112233' }

      await service.update('genre-1', dto)

      expect(prisma.genre.update.mock.calls[0]?.[0]?.data).toEqual(dto)
    })

    it('writes no field that was not given', async () => {
      await service.update('genre-1', {})

      expect(Object.keys(prisma.genre.update.mock.calls[0]?.[0]?.data ?? {})).toEqual([])
    })
  })

  describe('remove', () => {
    it('looks the genre up by id with its counts', async () => {
      prisma.genre.findUnique.mockResolvedValue(buildAdminGenre() as never)
      prisma.genre.delete.mockResolvedValue(buildAdminGenre() as never)

      await service.remove('genre-7')

      expect(prisma.genre.findUnique).toHaveBeenCalledWith({
        where: { id: 'genre-7' },
        select: ADMIN_GENRE_SELECT,
      })
    })

    it.each([
      { tracks: 0, albums: 1, artists: 1 },
      { tracks: 1, albums: 0, artists: 1 },
    ])('refuses while any reference remains (%o)', async (counts) => {
      prisma.genre.findUnique.mockResolvedValue(buildAdminGenre(counts) as never)

      await expect(service.remove('genre-1')).rejects.toBeInstanceOf(GenreInUseException)
      expect(prisma.genre.delete).not.toHaveBeenCalled()
    })
  })
})
