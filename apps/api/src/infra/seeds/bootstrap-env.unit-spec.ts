import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { LoadEnvFilesInput } from './load-env-files'

const FLAG = 'AUDIO_PROCESSING_WORKER_ENABLED'

/** Imports `bootstrap-env` fresh, with `loadEnvFiles` replaced so no real env file is read. */
async function importBootstrapEnv(): Promise<LoadEnvFilesInput[]> {
  const calls: LoadEnvFilesInput[] = []
  await jest.isolateModulesAsync(async () => {
    jest.doMock('./load-env-files', () => ({
      loadEnvFiles: (input: LoadEnvFilesInput) => {
        calls.push(input)
        return []
      },
    }))
    await import('./bootstrap-env')
  })
  return calls
}

describe('bootstrap-env', () => {
  let savedFlag: string | undefined

  beforeEach(() => {
    savedFlag = process.env[FLAG]
    delete process.env[FLAG]
  })

  afterEach(() => {
    if (savedFlag === undefined) delete process.env[FLAG]
    else process.env[FLAG] = savedFlag
    jest.dontMock('./load-env-files')
  })

  it('loads .env then .env.local from the apps/api package root', async () => {
    const calls = await importBootstrapEnv()

    expect(calls).toHaveLength(1)
    expect(calls[0]?.files).toEqual(['.env', '.env.local'])
    const root = calls[0]?.root ?? ''
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { name: string }
    expect(pkg.name).toBe('@bitrate/api')
  })

  it('disables the audio-processing worker when the flag is unset', async () => {
    await importBootstrapEnv()

    expect(process.env[FLAG]).toBe('false')
  })

  it('never overrides an explicit audio-processing worker flag', async () => {
    process.env[FLAG] = 'true'

    await importBootstrapEnv()

    expect(process.env[FLAG]).toBe('true')
  })
})
