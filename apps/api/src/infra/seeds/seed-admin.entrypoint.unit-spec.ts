import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'

const MOCKED_MODULES = [
  './bootstrap-env',
  './built-in-roles',
  './seed-admin.guard',
  './seeders/admin-fixtures.seeder',
  'pg',
  '@prisma/adapter-pg',
  '@prisma/client',
] as const

interface SeedAdminMocks {
  Pool: jest.Mock<(options: unknown) => object>
  assertAllowedEnvironment: jest.Mock<() => void>
}

/**
 * Imports `seed-admin` the way a spec or another module would — not as the process entrypoint —
 * with every collaborator replaced, so no env file, database or seeder is touched. A seed run
 * calls the guard and constructs the pool synchronously, before its first `await`.
 */
async function importSeedAdmin(): Promise<SeedAdminMocks> {
  const mocks: SeedAdminMocks = {
    Pool: jest.fn(() => ({ end: jest.fn() })),
    assertAllowedEnvironment: jest.fn<() => void>(),
  }
  await jest.isolateModulesAsync(async () => {
    jest.doMock('./bootstrap-env', () => ({}))
    jest.doMock('./built-in-roles', () => ({ ensureBuiltInRoles: jest.fn() }))
    jest.doMock('./seed-admin.guard', () => ({
      assertAllowedEnvironment: mocks.assertAllowedEnvironment,
    }))
    jest.doMock('./seeders/admin-fixtures.seeder', () => ({ AdminFixturesSeeder: jest.fn() }))
    jest.doMock('pg', () => ({ Pool: mocks.Pool }))
    jest.doMock('@prisma/adapter-pg', () => ({ PrismaPg: jest.fn() }))
    jest.doMock('@prisma/client', () => ({ PrismaClient: jest.fn(() => ({})) }))
    await import('./seed-admin')
  })
  return mocks
}

describe('seed-admin entrypoint guard', () => {
  beforeEach(() => {
    jest.spyOn(process, 'exit').mockImplementation(() => undefined as never)
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(console, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
    for (const name of MOCKED_MODULES) jest.dontMock(name)
  })

  it('does not start a seed run when imported rather than executed directly', async () => {
    const { Pool, assertAllowedEnvironment } = await importSeedAdmin()
    await new Promise((resolve) => setImmediate(resolve))

    expect(assertAllowedEnvironment).not.toHaveBeenCalled()
    expect(Pool).not.toHaveBeenCalled()
    expect(process.exit).not.toHaveBeenCalled()
  })
})
