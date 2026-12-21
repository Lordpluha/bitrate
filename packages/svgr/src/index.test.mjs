import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { runCli } = vi.hoisted(() => ({ runCli: vi.fn() }))

vi.mock('./cli.mjs', () => ({ runCli }))

const originalArgv = process.argv
const indexPath = fileURLToPath(new URL('./index.mjs', import.meta.url))

async function importWithScript(scriptPath) {
  process.argv = ['node', scriptPath]
  vi.resetModules()
  return import('./index.mjs')
}

beforeEach(() => {
  runCli.mockResolvedValue(undefined)
})

afterEach(() => {
  process.argv = originalArgv
  vi.clearAllMocks()
})

describe('package entry', () => {
  it('runs the CLI when executed directly as a script', async () => {
    await importWithScript(indexPath)

    expect(runCli).toHaveBeenCalledTimes(1)
  })

  it('does not run the CLI when imported as a library', async () => {
    await importWithScript('/somewhere/else/consumer.mjs')

    expect(runCli).not.toHaveBeenCalled()
  })

  it('re-exports the public API', async () => {
    const entry = await importWithScript('/somewhere/else/consumer.mjs')

    expect(entry.build).toEqual(expect.any(Function))
    expect(entry.dev).toEqual(expect.any(Function))
    expect(entry.processSvgFiles).toEqual(expect.any(Function))
    expect(entry.resolvePath).toEqual(expect.any(Function))
  })
})
