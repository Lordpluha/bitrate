import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { processSvgFiles } from './processor.mjs'

vi.mock('node:child_process', () => ({
  execFileSync: vi.fn(),
}))

const MONOCHROME_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <path fill="#000000" d="M12 2C6.48 2 2 6.48 2 12z"/>
</svg>`

const MULTICOLOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle fill="#1ed760" cx="12" cy="12" r="10"/>
  <path fill="#191414" d="M12 6v6l4 2"/>
</svg>`

let base
let inputDir
let outputDir
let logSpy

const logged = () => logSpy.mock.calls.map(([line]) => String(line))

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'svgr-proc-out-'))
  inputDir = path.join(base, 'input')
  outputDir = path.join(base, 'output')
  fs.mkdirSync(inputDir, { recursive: true })
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(execFileSync).mockReset()
  fs.rmSync(base, { recursive: true, force: true })
})

describe('processSvgFiles defaults', () => {
  it('cleans stale output when no options are given', async () => {
    fs.mkdirSync(outputDir, { recursive: true })
    fs.writeFileSync(path.join(outputDir, 'Stale.tsx'), '// stale')
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)

    await processSvgFiles(inputDir, outputDir)

    expect(fs.existsSync(path.join(outputDir, 'Stale.tsx'))).toBe(false)
  })

  it('adds no colour props when no colour variable names are given', async () => {
    fs.writeFileSync(path.join(inputDir, 'logo.svg'), MULTICOLOR_SVG)

    await processSvgFiles(inputDir, outputDir)

    const content = fs.readFileSync(path.join(outputDir, 'Logo.tsx'), 'utf-8')
    expect(content).not.toMatch(/interface LogoProps/)
  })

  it('logs only the summary line when not verbose', async () => {
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)
    fs.writeFileSync(path.join(inputDir, 'logo.svg'), MULTICOLOR_SVG)

    await processSvgFiles(inputDir, outputDir)

    expect(logged()).toHaveLength(1)
    expect(logged()[0]).toContain('2 components')
    expect(logged()[0]).toContain(outputDir)
  })

  it('reports an input directory without SVG files', async () => {
    await processSvgFiles(inputDir, outputDir)

    expect(logged()).toHaveLength(1)
    expect(logged()[0]).toContain(inputDir)
    expect(fs.existsSync(outputDir)).toBe(false)
  })
})

describe('processSvgFiles formatting', () => {
  it('formats the output directory with Biome, piping its output by default', async () => {
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)

    await processSvgFiles(inputDir, outputDir)

    expect(execFileSync).toHaveBeenCalledWith(
      'pnpm',
      ['exec', 'biome', 'check', '--write', outputDir],
      { stdio: 'pipe' },
    )
  })

  it('shows Biome output when verbose', async () => {
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)

    await processSvgFiles(inputDir, outputDir, { verbose: true })

    expect(execFileSync).toHaveBeenCalledWith('pnpm', expect.any(Array), { stdio: 'inherit' })
  })

  it('warns and still finishes when Biome fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(execFileSync).mockImplementation(() => {
      throw new Error('biome missing')
    })
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)

    await processSvgFiles(inputDir, outputDir)

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(fs.existsSync(path.join(outputDir, '.svgr-cache.json'))).toBe(true)
  })
})

describe('processSvgFiles verbose logging', () => {
  it('logs the file count, colour variables, each component and formatting', async () => {
    fs.writeFileSync(path.join(inputDir, 'logo.svg'), MULTICOLOR_SVG)

    await processSvgFiles(inputDir, outputDir, {
      verbose: true,
      colorVarNames: ['primaryColor', 'bgColor'],
    })

    const lines = logged()
    expect(lines).toHaveLength(5)
    expect(lines[0]).toContain('1 SVG files')
    expect(lines[1]).toContain('primaryColor, bgColor')
    expect(lines[2]).toContain('Logo (multicolor)')
  })

  it('omits the colour variables line when none are given', async () => {
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)

    await processSvgFiles(inputDir, outputDir, { verbose: true })

    const lines = logged()
    expect(lines).toHaveLength(4)
    expect(lines[1]).toContain('Arrow (monochrome)')
  })

  it('logs a short hash on a verbose cache hit and nothing on a quiet one', async () => {
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)
    await processSvgFiles(inputDir, outputDir)
    const { hash } = JSON.parse(fs.readFileSync(path.join(outputDir, '.svgr-cache.json'), 'utf-8'))

    logSpy.mockClear()
    await processSvgFiles(inputDir, outputDir)
    expect(logged()).toHaveLength(0)

    await processSvgFiles(inputDir, outputDir, { verbose: true })
    expect(logged()).toHaveLength(1)
    expect(logged()[0]).toContain(`(${hash.slice(0, 8)})`)
    expect(logged()[0]).not.toContain(hash)
  })
})
