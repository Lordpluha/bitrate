import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'

const MOCKED_MODULES = [
  './bootstrap-env',
  '@faker-js/faker',
  '@nestjs/core',
  'pg',
  '@prisma/adapter-pg',
  '@prisma/client',
  '../../app.module',
  '../../modules/tokens/token.service',
  '../../modules/tracks/ingest',
  './config',
  './download-resources.service',
  './faker.service',
  './seed.service',
] as const

const DATABASE_URL = 'postgresql://seed-spec@localhost:5432/seed_spec'

interface SeedMocks {
  Pool: jest.Mock<(options: unknown) => object>
  PrismaPg: jest.Mock<(pool: unknown) => object>
  PrismaClient: jest.Mock<(options: unknown) => object>
  createApplicationContext: jest.Mock<() => Promise<object>>
  fakerSeed: jest.Mock<(seed: number) => void>
  pool: object
  adapter: object
}

/**
 * Imports `seed` the way a spec or another module would — not as the process entrypoint — with
 * every collaborator replaced, so no env file, database, Nest context or seeder is touched.
 */
async function importSeed(): Promise<SeedMocks> {
  const pool = { end: jest.fn() }
  const adapter = { kind: 'adapter' }
  const mocks: SeedMocks = {
    Pool: jest.fn(() => pool),
    PrismaPg: jest.fn(() => adapter),
    PrismaClient: jest.fn(() => ({ $disconnect: jest.fn() })),
    createApplicationContext: jest.fn<() => Promise<object>>(),
    fakerSeed: jest.fn<(seed: number) => void>(),
    pool,
    adapter,
  }
  await jest.isolateModulesAsync(async () => {
    jest.doMock('./bootstrap-env', () => ({}))
    jest.doMock('@faker-js/faker', () => ({ faker: { seed: mocks.fakerSeed } }))
    jest.doMock('@nestjs/core', () => ({
      NestFactory: { createApplicationContext: mocks.createApplicationContext },
    }))
    jest.doMock('pg', () => ({ Pool: mocks.Pool }))
    jest.doMock('@prisma/adapter-pg', () => ({ PrismaPg: mocks.PrismaPg }))
    jest.doMock('@prisma/client', () => ({ PrismaClient: mocks.PrismaClient }))
    jest.doMock('../../app.module', () => ({ AppModule: class AppModule {} }))
    jest.doMock('../../modules/tokens/token.service', () => ({ TokenService: jest.fn() }))
    jest.doMock('../../modules/tracks/ingest', () => ({ TrackIngestService: jest.fn() }))
    jest.doMock('./config', () => ({ default: { clearBeforeImport: false } }))
    jest.doMock('./download-resources.service', () => ({ DownloadResourcesService: jest.fn() }))
    jest.doMock('./faker.service', () => ({ FakerService: jest.fn() }))
    jest.doMock('./seed.service', () => ({ SeedService: jest.fn() }))
    await import('./seed')
  })
  return mocks
}

describe('seed entrypoint', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL

  beforeEach(() => {
    process.env.DATABASE_URL = DATABASE_URL
    jest.spyOn(process, 'exit').mockImplementation(() => undefined as never)
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(console, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL
    else process.env.DATABASE_URL = originalDatabaseUrl
    jest.restoreAllMocks()
    for (const name of MOCKED_MODULES) jest.dontMock(name)
  })

  it('connects the Prisma client to DATABASE_URL through the pg adapter', async () => {
    const { Pool, PrismaPg, PrismaClient, pool, adapter } = await importSeed()

    expect(Pool).toHaveBeenCalledWith({ connectionString: DATABASE_URL })
    expect(PrismaPg).toHaveBeenCalledWith(pool)
    expect(PrismaClient).toHaveBeenCalledWith({ adapter })
  })

  it('does not start a seed run when imported rather than executed directly', async () => {
    const { createApplicationContext, fakerSeed } = await importSeed()
    await new Promise((resolve) => setImmediate(resolve))

    expect(fakerSeed).not.toHaveBeenCalled()
    expect(createApplicationContext).not.toHaveBeenCalled()
    expect(console.log).not.toHaveBeenCalled()
    expect(process.exit).not.toHaveBeenCalled()
  })
})
