import { lstat, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { createJobScratchDir, removeStaleScratchDirs } from './audio-scratch'

const PRIVATE_MODE = 0o700
const GETUID = Object.getOwnPropertyDescriptor(process, 'getuid')

/** Makes the process look like a different user than the one owning the test files. */
async function actAsOtherUser(path: string) {
  const owner = (await lstat(path)).uid
  jest.spyOn(process, 'getuid').mockReturnValue(owner + 1)
}

/** Simulates a platform (Windows) without POSIX user ids. */
function withoutUserIds() {
  Object.defineProperty(process, 'getuid', { configurable: true, value: undefined })
}

let root: string
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'scratch-owner-'))
})
afterEach(async () => {
  jest.restoreAllMocks()
  if (GETUID) Object.defineProperty(process, 'getuid', GETUID)
  await rm(root, { recursive: true, force: true })
})

describe('createJobScratchDir ownership', () => {
  it('refuses a base owned by another user', async () => {
    const base = join(root, 'jobs')
    await mkdir(base, { mode: PRIVATE_MODE })
    await actAsOtherUser(base)

    await expect(createJobScratchDir(base, 'job-')).rejects.toThrow(/another user/)
    expect(await readdir(base)).toEqual([])
  })

  it('skips the owner check on platforms without user ids', async () => {
    withoutUserIds()

    const dir = await createJobScratchDir(join(root, 'jobs'), 'job-')

    expect(dir.startsWith(join(root, 'jobs', 'job-'))).toBe(true)
  })
})

describe('removeStaleScratchDirs ownership and entry types', () => {
  let base: string
  beforeEach(async () => {
    base = join(root, 'jobs')
    await mkdir(base, { mode: PRIVATE_MODE })
  })

  it('keeps job directories owned by another user', async () => {
    await mkdir(join(base, 'job-a'))
    await actAsOtherUser(join(base, 'job-a'))

    await removeStaleScratchDirs(base)

    expect(await readdir(base)).toEqual(['job-a'])
  })

  it('removes job directories regardless of owner on platforms without user ids', async () => {
    await mkdir(join(base, 'job-a'))
    withoutUserIds()

    await removeStaleScratchDirs(base)

    expect(await readdir(base)).toEqual([])
  })

  it('leaves plain files in the base alone', async () => {
    await writeFile(join(base, 'note.txt'), 'x')

    await removeStaleScratchDirs(base)

    expect(await readdir(base)).toEqual(['note.txt'])
  })

  it('propagates read errors other than a missing base', async () => {
    const file = join(root, 'not-a-dir')
    await writeFile(file, 'x')

    await expect(removeStaleScratchDirs(file)).rejects.toMatchObject({ code: 'ENOTDIR' })
  })
})
