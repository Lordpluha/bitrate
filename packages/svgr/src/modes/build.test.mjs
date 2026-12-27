import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { processSvgFiles } from '../core/processor.mjs'
import { build } from './build.mjs'

vi.mock('../core/processor.mjs', () => ({ processSvgFiles: vi.fn() }))

class ExitCalled extends Error {
  constructor(code) {
    super(`process.exit(${code})`)
    this.code = code
  }
}

let logSpy
let errorSpy
let exitSpy

beforeEach(() => {
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new ExitCalled(code)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('build', () => {
  it('announces the build before converting', async () => {
    await build('/in', '/out')

    expect(logSpy).toHaveBeenCalledTimes(1)
  })

  it('processes the input with clean and verbose enabled by default', async () => {
    await build('/in', '/out')

    expect(processSvgFiles).toHaveBeenCalledWith('/in', '/out', {
      clean: true,
      verbose: true,
    })
  })

  it('lets caller options extend and override the defaults', async () => {
    await build('/in', '/out', { verbose: false, colorVarNames: ['--a'] })

    expect(processSvgFiles).toHaveBeenCalledWith('/in', '/out', {
      clean: true,
      verbose: false,
      colorVarNames: ['--a'],
    })
  })

  it('does not exit when processing succeeds', async () => {
    await build('/in', '/out')

    expect(exitSpy).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('reports the error and exits with code 1 when processing fails', async () => {
    const failure = new Error('boom')
    processSvgFiles.mockRejectedValueOnce(failure)

    await expect(build('/in', '/out')).rejects.toMatchObject({ code: 1 })

    expect(errorSpy).toHaveBeenCalledWith(expect.any(String), failure)
    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})
