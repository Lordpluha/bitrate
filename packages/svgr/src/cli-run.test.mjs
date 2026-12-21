import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runCli } from './cli.mjs'
import { build } from './modes/build.mjs'
import { dev } from './modes/dev.mjs'
import { resolvePath } from './utils/resolve-path.mjs'

vi.mock('./modes/build.mjs', () => ({ build: vi.fn() }))
vi.mock('./modes/dev.mjs', () => ({ dev: vi.fn() }))
vi.mock('./utils/resolve-path.mjs', () => ({ resolvePath: vi.fn() }))

class ExitCalled extends Error {
  constructor(code) {
    super(`process.exit(${code})`)
    this.code = code
  }
}

const originalArgv = process.argv
let errorSpy
let logSpy

function runWith(...args) {
  process.argv = ['node', 'react-svgr', ...args]
  return runCli()
}

function logged() {
  return logSpy.mock.calls.map((call) => call.join(' ')).join('\n')
}

beforeEach(() => {
  resolvePath.mockImplementation(async (inputPath) => `/resolved/${inputPath}`)
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new ExitCalled(code)
  })
})

afterEach(() => {
  process.argv = originalArgv
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('runCli path resolution', () => {
  it('resolves the input through resolvePath relative to the working directory', async () => {
    await runWith('build', '-i', 'icons', '-o', 'out')

    expect(resolvePath).toHaveBeenCalledWith('icons', process.cwd())
  })

  it('resolves a plain output path against the working directory', async () => {
    await runWith('build', '-i', 'icons', '-o', 'out')

    expect(build).toHaveBeenCalledWith(
      '/resolved/icons',
      path.resolve(process.cwd(), 'out'),
      expect.any(Object),
    )
    expect(resolvePath).toHaveBeenCalledTimes(1)
  })

  it('resolves a package-scoped output path through resolvePath', async () => {
    await runWith('build', '-i', 'icons', '-o', '@bitrate/ui-react/src/icons')

    expect(build.mock.calls[0][1]).toBe('/resolved/@bitrate/ui-react/src/icons')
  })

  it('does not treat a trailing @ as a package-scoped output path', async () => {
    await runWith('build', '-i', 'icons', '-o', 'out@')

    expect(build.mock.calls[0][1]).toBe(path.resolve(process.cwd(), 'out@'))
  })

  it('reports a resolution failure and exits with 1', async () => {
    resolvePath.mockRejectedValueOnce(new Error('package not found'))

    await expect(runWith('dev', '-i', '@x/y', '-o', 'out')).rejects.toMatchObject({ code: 1 })

    expect(errorSpy).toHaveBeenCalledWith('❌ Failed to resolve paths:', 'package not found')
    expect(dev).not.toHaveBeenCalled()
  })
})

describe('runCli color variables', () => {
  it('passes an empty list when no variables are given', async () => {
    await runWith('build', '-i', 'icons', '-o', 'out')

    expect(build.mock.calls[0][2]).toEqual({ colorVarNames: [] })
  })

  it('trims names and drops empty entries', async () => {
    await runWith('watch', '-i', 'icons', '-o', 'out', '--vars', ' primary , ,secondary,')

    expect(dev.mock.calls[0][2]).toEqual({ colorVarNames: ['primary', 'secondary'] })
  })

  it('passes the variables to build mode', async () => {
    await runWith('build', '-i', 'icons', '-o', 'out', '--variables', 'accent')

    expect(build.mock.calls[0][2]).toEqual({ colorVarNames: ['accent'] })
  })
})

describe('runCli progress output', () => {
  it('logs the resolved input and output directories', async () => {
    await runWith('build', '-i', 'icons', '-o', 'out')

    const text = logged()
    expect(text).toContain('Input:  /resolved/icons')
    expect(text).toContain(`Output: ${path.resolve(process.cwd(), 'out')}`)
  })

  it('logs color variables only when some are given', async () => {
    await runWith('build', '-i', 'icons', '-o', 'out', '--vars', 'primary, secondary')
    expect(logged()).toContain('Color variables: primary, secondary')

    logSpy.mockClear()
    await runWith('build', '-i', 'icons', '-o', 'out')
    expect(logged()).not.toContain('Color variables')
  })
})
