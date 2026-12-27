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

function runWith(...args) {
  process.argv = ['node', 'react-svgr', ...args]
  return runCli()
}

function usageText() {
  return errorSpy.mock.calls.map((call) => call.join(' ')).join('\n')
}

beforeEach(() => {
  resolvePath.mockImplementation(async (inputPath) => `/resolved/${inputPath}`)
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new ExitCalled(code)
  })
})

afterEach(() => {
  process.argv = originalArgv
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('runCli usage errors', () => {
  it.each([
    ['no arguments', []],
    ['missing mode', ['-i', 'icons', '-o', 'out']],
    ['missing input', ['build', '-o', 'out']],
    ['missing output', ['build', '-i', 'icons']],
    ['unknown command', ['publish', '-i', 'icons', '-o', 'out']],
  ])('prints usage and exits with 1 on %s', async (_label, args) => {
    await expect(runWith(...args)).rejects.toMatchObject({ code: 1 })

    expect(build).not.toHaveBeenCalled()
    expect(dev).not.toHaveBeenCalled()
  })

  it('documents every command, option and example in the usage text', async () => {
    await expect(runWith()).rejects.toBeInstanceOf(ExitCalled)

    const text = usageText()
    for (const fragment of [
      'Usage: react-svgr [command] [options]',
      'Commands:',
      'build             Build SVG to React components once',
      'dev, watch        Watch mode for development',
      'Options:',
      '-i, --input      Input directory',
      '-o, --output     Output directory',
      '--variables      Comma-separated color variable names',
      'Examples:',
      '# Build from the package assets',
      'react-svgr build -i ./assets/icons -o src/icons/svgr',
      '# Build from relative path',
      'react-svgr build -i ../ui-react/assets/icons -o src/icons/svgr',
      '# With color variables',
      '--variables "primaryColor,secondaryColor"',
      '# Watch mode',
      'react-svgr dev --input ./assets/icons --output src/icons/svgr',
    ]) {
      expect(text).toContain(fragment)
    }
  })
})

describe('runCli argument parsing', () => {
  it.each([
    ['short flags', ['build', '-i', 'icons', '-o', 'out']],
    ['long flags', ['build', '--input', 'icons', '--output', 'out']],
    ['flags before the command', ['-i', 'icons', '-o', 'out', 'build']],
  ])('runs build with %s', async (_label, args) => {
    await runWith(...args)

    expect(build).toHaveBeenCalledTimes(1)
    expect(build.mock.calls[0][0]).toBe('/resolved/icons')
    expect(build.mock.calls[0][1]).toMatch(/[\\/]out$/)
    expect(dev).not.toHaveBeenCalled()
    expect(process.exit).not.toHaveBeenCalled()
  })

  it.each(['dev', 'watch'])('runs dev mode for the %s command', async (mode) => {
    await runWith(mode, '-i', 'icons', '-o', 'out')

    expect(dev).toHaveBeenCalledTimes(1)
    expect(dev.mock.calls[0][0]).toBe('/resolved/icons')
    expect(build).not.toHaveBeenCalled()
  })

  it('keeps the first command and ignores later ones', async () => {
    await runWith('build', 'dev', '-i', 'icons', '-o', 'out')

    expect(build).toHaveBeenCalledTimes(1)
    expect(dev).not.toHaveBeenCalled()
  })

  it('ignores unknown positional arguments before the command', async () => {
    await runWith('extra', 'watch', '-i', 'icons', '-o', 'out')

    expect(dev).toHaveBeenCalledTimes(1)
  })

  it('treats a flag value equal to a command name as the value, not the mode', async () => {
    await runWith('-i', 'dev', '-o', 'out', 'build')

    expect(build).toHaveBeenCalledTimes(1)
    expect(build.mock.calls[0][0]).toBe('/resolved/dev')
    expect(dev).not.toHaveBeenCalled()
  })

  it.each([
    ['--variables', 'primary,secondary'],
    ['--vars', 'primary,secondary'],
  ])('reads color variables from %s', async (flag, value) => {
    await runWith('build', '-i', 'icons', '-o', 'out', flag, value)

    expect(build.mock.calls[0][2]).toEqual({ colorVarNames: ['primary', 'secondary'] })
  })
})
