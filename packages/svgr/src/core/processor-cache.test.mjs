import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { glob } from 'glob'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { processSvgFiles } from './processor.mjs'

vi.mock('node:child_process', () => ({
  execFileSync: vi.fn(),
}))

// Pass-through by default; individual tests replay a different traversal order.
vi.mock('glob', async (importOriginal) => {
  const actual = await importOriginal()
  return { glob: vi.fn(actual.glob) }
})

// White, not black: SVGO strips the default black fill, leaving nothing to turn into
// currentColor. White is not a default, so it survives and is replaced.
const MONOCHROME_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <path fill="#ffffff" d="M12 2C6.48 2 2 6.48 2 12z"/>
</svg>`

const MULTICOLOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle fill="#1ed760" cx="12" cy="12" r="10"/>
  <path fill="#191414" d="M12 6v6l4 2"/>
</svg>`

let base
let inputDir
let outputDir

const marker = () => path.join(outputDir, 'untouched.marker')
const read = (file) => fs.readFileSync(path.join(outputDir, file), 'utf-8')

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'svgr-proc-cache-'))
  inputDir = path.join(base, 'input')
  outputDir = path.join(base, 'output')
  fs.mkdirSync(inputDir, { recursive: true })
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  fs.rmSync(base, { recursive: true, force: true })
})

describe('processSvgFiles source hash', () => {
  it('treats a different file traversal order as unchanged', async () => {
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)
    fs.writeFileSync(path.join(inputDir, 'logo.svg'), MULTICOLOR_SVG)
    await processSvgFiles(inputDir, outputDir)
    fs.writeFileSync(marker(), 'still here')

    const files = (await glob('**/*.svg', { cwd: inputDir, absolute: true })).sort()
    vi.mocked(glob).mockResolvedValueOnce([...files].reverse())
    await processSvgFiles(inputDir, outputDir)

    expect(fs.existsSync(marker())).toBe(true)
  })

  it('regenerates when an SVG is renamed with the same content', async () => {
    fs.writeFileSync(path.join(inputDir, 'arrow.svg'), MONOCHROME_SVG)
    await processSvgFiles(inputDir, outputDir)

    fs.renameSync(path.join(inputDir, 'arrow.svg'), path.join(inputDir, 'pointer.svg'))
    await processSvgFiles(inputDir, outputDir)

    expect(fs.existsSync(path.join(outputDir, 'Pointer.tsx'))).toBe(true)
    expect(fs.existsSync(path.join(outputDir, 'Arrow.tsx'))).toBe(false)
  })

  it('regenerates when an SVG changes content under the same name', async () => {
    fs.writeFileSync(path.join(inputDir, 'logo.svg'), MONOCHROME_SVG)
    await processSvgFiles(inputDir, outputDir)
    expect(read('Logo.tsx')).toContain('currentColor')

    fs.writeFileSync(path.join(inputDir, 'logo.svg'), MULTICOLOR_SVG)
    await processSvgFiles(inputDir, outputDir)

    expect(read('Logo.tsx')).not.toContain('currentColor')
  })

  it('regenerates when colour variable names are reordered', async () => {
    fs.writeFileSync(path.join(inputDir, 'logo.svg'), MULTICOLOR_SVG)
    await processSvgFiles(inputDir, outputDir, { colorVarNames: ['primaryColor', 'bgColor'] })
    expect(read('Logo.tsx')).toMatch(/primaryColor\s*=\s*"#1ed760"/)

    await processSvgFiles(inputDir, outputDir, { colorVarNames: ['bgColor', 'primaryColor'] })

    expect(read('Logo.tsx')).toMatch(/bgColor\s*=\s*"#1ed760"/)
  })
})
