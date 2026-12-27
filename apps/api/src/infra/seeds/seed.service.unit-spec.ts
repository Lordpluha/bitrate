import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { PrismaClient } from '@prisma/client'
import { untypedSpy } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import type { DownloadResourcesService } from './download-resources.service'
import type { FakerService } from './faker.service'
import { SeedService } from './seed.service'
import { CatalogSeeder } from './seeders/catalog.seeder'
import { LibrarySeeder } from './seeders/library.seeder'
import { NcsImportSeeder } from './seeders/ncs-import.seeder'
import type { IPasswordHasher, ITrackIngestService, NcsImportStats } from './seeders/seed.types'

const mockRun = jest.fn<() => Promise<NcsImportStats>>()
const mockCatalog = {
  createCatalogMetadata: jest.fn<() => Promise<void>>(),
  createAlbumsForArtists: jest.fn<() => Promise<void>>(),
}
const mockLibrary = {
  createUsers: jest.fn<(count: number) => Promise<void>>(),
  createPlaylistsForUsers: jest.fn<(count: number) => Promise<void>>(),
  createUserLikes: jest.fn<() => Promise<void>>(),
}

// Factories keep the real seeders (and the unbuilt `@bitrate/ncs-parser` they import) out of the run.
jest.mock('./seeders/ncs-import.seeder', () => ({
  NcsImportSeeder: jest.fn(() => ({ run: mockRun })),
}))
jest.mock('./seeders/catalog.seeder', () => ({ CatalogSeeder: jest.fn(() => mockCatalog) }))
jest.mock('./seeders/library.seeder', () => ({ LibrarySeeder: jest.fn(() => mockLibrary) }))

const ncsImportMock = jest.mocked(NcsImportSeeder)
const catalogMock = jest.mocked(CatalogSeeder)
const libraryMock = jest.mocked(LibrarySeeder)

const prisma = mockDeep<PrismaClient>()
const downloadService = mockDeep<DownloadResourcesService>()
const fakerService = mockDeep<FakerService>()
const trackUploadService = mockDeep<ITrackIngestService>()
const passwordHasher = mockDeep<IPasswordHasher>()

const createService = (): SeedService =>
  new SeedService(prisma, downloadService, fakerService, trackUploadService, passwordHasher)

/** The operation lists `$transaction` received, read without Prisma's overload types. */
const transactionBatches = (): unknown[][] =>
  (untypedSpy(prisma.$transaction) as { mock: { calls: unknown[][] } }).mock.calls.map(
    (call) => call[0] as unknown[],
  )

const loggedLines = (spy: jest.SpiedFunction<Logger['log']>): unknown[] =>
  spy.mock.calls.map((call) => call[0])

describe('SeedService', () => {
  let logSpy: jest.SpiedFunction<Logger['log']>

  beforeEach(() => {
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.clearAllMocks()
    jest.restoreAllMocks()
  })

  it('builds each seeder with the collaborators it needs', () => {
    createService()

    expect(untypedSpy(ncsImportMock)).toHaveBeenCalledWith(
      prisma,
      downloadService,
      trackUploadService,
    )
    expect(untypedSpy(catalogMock)).toHaveBeenCalledWith(prisma)
    expect(untypedSpy(libraryMock)).toHaveBeenCalledWith(prisma, fakerService, passwordHasher)
  })

  it('imports from NCS and returns the import stats', async () => {
    const stats: NcsImportStats = { totalTracksImported: 12, totalArtistsImported: 3 }
    const service = createService()
    mockRun.mockResolvedValue(stats)

    await expect(service.importFromNCS()).resolves.toBe(stats)
    expect(loggedLines(logSpy)).toContain('📡 STEP 1: Importing from NCS')
  })

  it('logs the step banner around the step title before running it', async () => {
    const service = createService()
    let linesBeforeRun = -1
    mockRun.mockImplementation(() => {
      linesBeforeRun = logSpy.mock.calls.length
      return Promise.resolve({ totalTracksImported: 0, totalArtistsImported: 0 })
    })

    await service.importFromNCS()

    const [opening, title, closing] = loggedLines(logSpy)
    expect(opening).toMatch(/^\n═+$/)
    expect(title).toBe('📡 STEP 1: Importing from NCS')
    expect(closing).toMatch(/^═+$/)
    expect(linesBeforeRun).toBe(3)
    expect(mockRun).toHaveBeenCalledTimes(1)
  })

  it('delegates the catalogue steps to the catalog seeder', async () => {
    const service = createService()

    await service.createCatalogMetadata()
    await service.createAlbumsForArtists()

    expect(mockCatalog.createCatalogMetadata).toHaveBeenCalledTimes(1)
    expect(mockCatalog.createAlbumsForArtists).toHaveBeenCalledTimes(1)
  })

  it('delegates the library steps to the library seeder with the requested counts', async () => {
    const service = createService()

    await service.createUsers(7)
    await service.createPlaylistsForUsers(9)
    await service.createUserLikes()

    expect(mockLibrary.createUsers).toHaveBeenCalledWith(7)
    expect(mockLibrary.createPlaylistsForUsers).toHaveBeenCalledWith(9)
    expect(mockLibrary.createUserLikes).toHaveBeenCalledTimes(1)
  })

  it('uses 50 users and 100 playlists by default', async () => {
    const service = createService()

    await service.createUsers()
    await service.createPlaylistsForUsers()

    expect(mockLibrary.createUsers).toHaveBeenCalledWith(50)
    expect(mockLibrary.createPlaylistsForUsers).toHaveBeenCalledWith(100)
  })

  it('clears every seeded table in one transaction', async () => {
    const service = createService()

    await service.clearDatabase()

    const batches = transactionBatches()
    expect(batches).toHaveLength(1)
    expect(batches[0]).toHaveLength(7)
    for (const model of [
      prisma.auditLog,
      prisma.moderationReport,
      prisma.user,
      prisma.album,
      prisma.track,
      prisma.artist,
      prisma.genre,
    ]) {
      expect(model.deleteMany).toHaveBeenCalledTimes(1)
    }
    expect(logSpy).toHaveBeenCalledTimes(2)
  })

  it('prints imported counts next to the database totals', async () => {
    prisma.artist.count.mockResolvedValue(11)
    prisma.track.count.mockResolvedValue(22)
    prisma.album.count.mockResolvedValue(33)
    prisma.user.count.mockResolvedValue(44)
    prisma.playlist.count.mockResolvedValue(55)
    prisma.genre.count.mockResolvedValue(66)
    prisma.listeningHistory.count.mockResolvedValue(77)
    const service = createService()

    await service.printStats({ totalArtistsImported: 5, totalTracksImported: 6 })

    const lines = loggedLines(logSpy).map(String)
    expect(lines.slice(0, 3)).toEqual([
      expect.stringMatching(/^\n═+$/),
      '📊 FINAL SUMMARY',
      expect.stringMatching(/^═+$/),
    ])
    expect(lines.slice(3)).toEqual([
      expect.stringMatching(/Artists .*5 imported, 11 total$/),
      expect.stringMatching(/Tracks .*6 imported, 22 total$/),
      expect.stringMatching(/Albums: +33$/),
      expect.stringMatching(/Users .*44$/),
      expect.stringMatching(/Playlists .*55$/),
      expect.stringMatching(/Genres: +66$/),
      expect.stringMatching(/Listening history: +77$/),
    ])
  })
})
