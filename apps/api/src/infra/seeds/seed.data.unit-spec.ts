import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'

const VAR = 'SEED_USER_PASSWORD'

/** Imports `seed.data` fresh so `SEED_PASSWORD` is read from the current environment. */
async function importSeedPassword(): Promise<string> {
  let password = ''
  await jest.isolateModulesAsync(async () => {
    const data = await import('./seed.data')
    password = data.SEED_PASSWORD
  })
  return password
}

describe('SEED_PASSWORD', () => {
  let saved: string | undefined

  beforeEach(() => {
    saved = process.env[VAR]
    delete process.env[VAR]
  })

  afterEach(() => {
    if (saved === undefined) delete process.env[VAR]
    else process.env[VAR] = saved
  })

  it('falls back to the documented development password when SEED_USER_PASSWORD is unset', async () => {
    expect(await importSeedPassword()).toBe('password123')
  })

  it('uses SEED_USER_PASSWORD when it is set', async () => {
    process.env[VAR] = 'custom-seed-secret'

    expect(await importSeedPassword()).toBe('custom-seed-secret')
  })
})
