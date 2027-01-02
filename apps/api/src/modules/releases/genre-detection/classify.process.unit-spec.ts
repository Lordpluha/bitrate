import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'

const hearGenres = jest.fn<(...args: unknown[]) => Promise<string[]>>()
jest.mock('./hear-genres', () => ({ hearGenres: (...args: unknown[]) => hearGenres(...args) }))

const argv = process.argv
const settled = () => new Promise((resolve) => setImmediate(resolve))

/** Runs the entry as `node classify.process.js <args>`. */
async function runEntry(...args: string[]) {
  process.argv = ['node', 'classify.process.js', ...args]
  await jest.isolateModulesAsync(async () => {
    await import('./classify.process')
  })
  await settled()
}

describe('classify.process', () => {
  let stdout: jest.SpiedFunction<typeof process.stdout.write>
  let stderr: jest.SpiedFunction<typeof process.stderr.write>

  beforeEach(() => {
    stdout = jest.spyOn(process.stdout, 'write').mockReturnValue(true)
    stderr = jest.spyOn(process.stderr, 'write').mockReturnValue(true)
  })

  afterEach(() => {
    process.argv = argv
    process.exitCode = undefined
    jest.restoreAllMocks()
  })

  it('prints what it heard as JSON', async () => {
    hearGenres.mockResolvedValueOnce(['House'])
    await runEntry('/m.onnx', '/a', '35', '95')
    expect(hearGenres).toHaveBeenLastCalledWith('/m.onnx', '/a', [35, 95])
    expect(stdout).toHaveBeenCalledWith('["House"]')
    expect(process.exitCode).toBeUndefined()
  })

  it('exits with an error when the model fails', async () => {
    hearGenres.mockRejectedValueOnce(new Error('no model'))
    await runEntry()
    expect(hearGenres).toHaveBeenLastCalledWith('', '', [])
    expect(stderr).toHaveBeenCalledWith('Error: no model')
    expect(process.exitCode).toBe(1)
  })
})
