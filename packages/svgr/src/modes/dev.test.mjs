import fs from 'node:fs'
import path from 'node:path'
import { glob } from 'glob'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { convertSvgToComponent, generateIndexFile } from '../core/converter.mjs'
import { processSvgFiles } from '../core/processor.mjs'
import { dev } from './dev.mjs'

vi.mock('node:fs', () => ({
  default: {
    watch: vi.fn(),
    promises: { access: vi.fn(), unlink: vi.fn() },
  },
}))
vi.mock('glob', () => ({ glob: vi.fn() }))
vi.mock('../core/converter.mjs', () => ({
  convertSvgToComponent: vi.fn(),
  generateIndexFile: vi.fn(),
}))
vi.mock('../core/processor.mjs', () => ({ processSvgFiles: vi.fn() }))

const IN = '/icons'
const OUT = '/out'

let logSpy
let errorSpy
let onChange
let watcherOn

function logged() {
  return logSpy.mock.calls.map((call) => call.join(' ')).join('\n')
}

function fileExists(exists) {
  fs.promises.access.mockImplementation(() =>
    exists ? Promise.resolve() : Promise.reject(new Error('ENOENT')),
  )
}

beforeEach(() => {
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  watcherOn = vi.fn()
  fs.watch.mockImplementation((_dir, _options, listener) => {
    onChange = listener
    return { on: watcherOn }
  })
  fs.promises.unlink.mockResolvedValue(undefined)
  glob.mockResolvedValue(['/icons/nested/arrow-left.svg'])
  fileExists(true)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('dev startup', () => {
  it('builds once with clean and verbose defaults merged with caller options', async () => {
    await dev(IN, OUT, { verbose: false, colorVarNames: ['--a'] })

    expect(processSvgFiles).toHaveBeenCalledWith(IN, OUT, {
      clean: true,
      verbose: false,
      colorVarNames: ['--a'],
    })
  })

  it('uses clean and verbose when no options are given', async () => {
    await dev(IN, OUT)

    expect(processSvgFiles).toHaveBeenCalledWith(IN, OUT, { clean: true, verbose: true })
  })

  it('watches the input directory recursively and persistently', async () => {
    await dev(IN, OUT)

    expect(fs.watch).toHaveBeenCalledWith(
      IN,
      { recursive: true, persistent: true },
      expect.any(Function),
    )
  })

  it('announces watching before and after the initial build', async () => {
    await dev(IN, OUT)

    expect(logSpy).toHaveBeenCalledTimes(2)
    expect(logged()).toContain('Watching for changes')
  })

  it('reports watcher errors', async () => {
    await dev(IN, OUT)
    const failure = new Error('watch failed')
    const [event, handler] = watcherOn.mock.calls[0]

    handler(failure)

    expect(event).toBe('error')
    expect(errorSpy).toHaveBeenCalledWith(expect.any(String), failure)
  })
})

describe('dev change handling', () => {
  it('ignores files that are not SVG', async () => {
    await dev(IN, OUT)

    await onChange('change', 'notes.txt')

    expect(fs.promises.access).not.toHaveBeenCalled()
    expect(convertSvgToComponent).not.toHaveBeenCalled()
  })

  it('ignores events without a filename', async () => {
    await dev(IN, OUT)

    await expect(onChange('rename', null)).resolves.toBeUndefined()
    expect(fs.promises.access).not.toHaveBeenCalled()
  })

  it('converts an added SVG with an empty colour list by default', async () => {
    await dev(IN, OUT)

    await onChange('rename', 'arrow.svg')

    expect(fs.promises.access).toHaveBeenCalledWith(path.join(IN, 'arrow.svg'))
    expect(convertSvgToComponent).toHaveBeenCalledWith(path.join(IN, 'arrow.svg'), OUT, [])
    expect(fs.promises.unlink).not.toHaveBeenCalled()
    expect(logged()).toContain('New SVG detected: arrow.svg')
    expect(logged()).not.toContain('SVG changed')
  })

  it('passes configured colour variables and logs a change event', async () => {
    await dev(IN, OUT, { colorVarNames: ['--brand'] })

    await onChange('change', 'arrow.svg')

    expect(convertSvgToComponent).toHaveBeenCalledWith(path.join(IN, 'arrow.svg'), OUT, ['--brand'])
    expect(logged()).toContain('SVG changed: arrow.svg')
    expect(logged()).not.toContain('New SVG detected')
  })

  it('regenerates the index from every SVG after an update', async () => {
    await dev(IN, OUT)
    logSpy.mockClear()

    await onChange('change', 'arrow.svg')

    expect(glob).toHaveBeenCalledWith('**/*.svg', { cwd: IN, absolute: true })
    expect(generateIndexFile).toHaveBeenCalledWith(
      [{ componentName: 'ArrowLeft', outputFilename: 'ArrowLeft.tsx' }],
      OUT,
    )
    expect(logSpy).toHaveBeenCalledTimes(2)
  })

  it('removes the component and regenerates the index when the SVG is gone', async () => {
    fileExists(false)
    await dev(IN, OUT)
    logSpy.mockClear()

    await onChange('rename', 'sub/close-icon.svg')

    expect(convertSvgToComponent).not.toHaveBeenCalled()
    expect(fs.promises.unlink).toHaveBeenCalledWith(path.join(OUT, 'CloseIcon.tsx'))
    expect(glob).toHaveBeenCalledWith('**/*.svg', { cwd: IN, absolute: true })
    expect(generateIndexFile).toHaveBeenCalledWith(
      [{ componentName: 'ArrowLeft', outputFilename: 'ArrowLeft.tsx' }],
      OUT,
    )
    expect(logged()).toContain('SVG deleted: sub/close-icon.svg')
    expect(logSpy).toHaveBeenCalledTimes(2)
  })

  it('still updates the index when the component file is already missing', async () => {
    fileExists(false)
    fs.promises.unlink.mockRejectedValue(new Error('ENOENT'))
    await dev(IN, OUT)

    await onChange('rename', 'arrow.svg')

    expect(generateIndexFile).toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('reports conversion errors without rejecting', async () => {
    convertSvgToComponent.mockRejectedValueOnce(new Error('bad svg'))
    await dev(IN, OUT)

    await expect(onChange('change', 'arrow.svg')).resolves.toBeUndefined()

    expect(errorSpy).toHaveBeenCalledWith(expect.any(String), 'bad svg')
    expect(generateIndexFile).not.toHaveBeenCalled()
  })
})
