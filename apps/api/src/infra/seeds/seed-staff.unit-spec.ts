import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'

const ENV_KEYS = ['ADMIN_EMAIL', 'ADMIN_USERNAME', 'ADMIN_PASSWORD', 'ADMIN_ROLE'] as const

type PoolConstructor = jest.Mock<(options: unknown) => object>

/**
 * Imports `seed-staff` the way a spec or another module would — not as the process entrypoint —
 * with every collaborator replaced, so no env file, database or hash is touched. Returns the
 * `Pool` constructor mock: a seed run constructs a pool synchronously, before its first `await`.
 */
async function importSeedStaff(): Promise<PoolConstructor> {
  const Pool: PoolConstructor = jest.fn(() => ({ end: jest.fn() }))
  await jest.isolateModulesAsync(async () => {
    jest.doMock('./bootstrap-env', () => ({}))
    jest.doMock('./built-in-roles', () => ({ ensureBuiltInRoles: jest.fn() }))
    jest.doMock('@modules/admin-auth', () => ({ MODERATOR_TEMPLATE: [] }))
    jest.doMock('pg', () => ({ Pool }))
    jest.doMock('@prisma/adapter-pg', () => ({ PrismaPg: jest.fn() }))
    jest.doMock('@prisma/client', () => ({ PrismaClient: jest.fn(() => ({})) }))
    jest.doMock('argon2', () => ({ hash: jest.fn(), argon2id: 2 }))
    await import('./seed-staff')
  })
  return Pool
}

describe('seed-staff entrypoint guard', () => {
  const saved = new Map<string, string | undefined>()

  beforeEach(() => {
    for (const key of ENV_KEYS) saved.set(key, process.env[key])
    process.env.ADMIN_EMAIL = 'ops@bitrate.test'
    process.env.ADMIN_USERNAME = 'ops'
    process.env.ADMIN_PASSWORD = 'a-long-enough-password'
    process.env.ADMIN_ROLE = 'ADMIN'
    jest.spyOn(process, 'exit').mockImplementation(() => undefined as never)
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(console, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const value = saved.get(key)
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    jest.restoreAllMocks()
    for (const name of [
      './bootstrap-env',
      './built-in-roles',
      '@modules/admin-auth',
      'pg',
      '@prisma/adapter-pg',
      '@prisma/client',
      'argon2',
    ]) {
      jest.dontMock(name)
    }
  })

  it('does not start a seed run when imported rather than executed directly', async () => {
    const Pool = await importSeedStaff()

    expect(Pool).not.toHaveBeenCalled()
    expect(process.exit).not.toHaveBeenCalled()
  })
})
