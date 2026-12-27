import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { convertSvgToComponent, generateIndexFile } from './converter.mjs'

// Named colours survive SVGO for multicolor icons (convertColors is off), so the
// converter has to map them back through their original spelling.
const PAINTED_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <defs><linearGradient id="g"><stop offset="0" stop-color="red"/><stop offset="1" stop-color="#1ed760"/></linearGradient></defs>
  <path fill="red" d="M0 0h10v10H0z"/>
  <path fill="none" stroke="red" d="M12 12h10"/>
  <path fill="#1ed760" stroke="#1ed760" d="M0 20h4v4H0z"/>
  <rect fill="url(#g)" x="12" y="0" width="10" height="10"/>
</svg>`

const MULTICOLOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle fill="#1ed760" cx="12" cy="12" r="10"/>
  <path fill="#191414" d="M12 6v6l4 2"/>
</svg>`

const MONOCHROME_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <path fill="#ffffff" d="M12 2C6.48 2 2 6.48 2 12z"/>
</svg>`

let tmpDir

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svgr-colors-test-'))
})

afterEach(() => {
  vi.restoreAllMocks()
  fs.rmSync(tmpDir, { recursive: true, force: true })
})

async function convert(name, svg, colorVarNames) {
  const svgPath = path.join(tmpDir, `${name}.svg`)
  fs.writeFileSync(svgPath, svg)
  const result = await convertSvgToComponent(svgPath, tmpDir, colorVarNames)
  return { result, code: fs.readFileSync(path.join(tmpDir, result.outputFilename), 'utf-8') }
}

describe('convertSvgToComponent colour props', () => {
  it('declares every colour variable as an optional string prop', async () => {
    const { code } = await convert('logo', MULTICOLOR_SVG, ['primaryColor', 'bgColor'])
    expect(code).toMatch(/primaryColor\?: string/)
    expect(code).toMatch(/bgColor\?: string/)
  })

  it('binds hex fills to their colour variables', async () => {
    const { code } = await convert('logo', MULTICOLOR_SVG, ['primaryColor', 'bgColor'])
    expect(code).toContain('fill={primaryColor}')
    expect(code).toContain('fill={bgColor}')
    expect(code).not.toMatch(/fill="#1ed760"/i)
  })

  it('binds fill, stroke and stop colours written as named colours', async () => {
    const { code } = await convert('painted', PAINTED_SVG, ['accent', 'brand'])
    expect(code).toContain('fill={accent}')
    expect(code).toContain('stroke={accent}')
    expect(code).toContain('stopColor={accent}')
    expect(code).toContain('fill={brand}')
    expect(code).toContain('stroke={brand}')
    expect(code).toContain('stopColor={brand}')
    expect(code).not.toMatch(/="red"/)
    expect(code).toMatch(/accent\s*=\s*"#ff0000"/)
  })

  it('keeps literal colours and no props interface when no variable names are given', async () => {
    const { code } = await convert('logo', MULTICOLOR_SVG)
    expect(code).not.toMatch(/interface LogoProps/)
    expect(code).toMatch(/fill="#1ed760"/i)
  })

  it('ignores colour variable names for monochrome icons', async () => {
    const { result, code } = await convert('icon', MONOCHROME_SVG, ['primaryColor'])
    expect(result.isMonochrome).toBe(true)
    expect(code).not.toContain('primaryColor')
    expect(code).toContain('currentColor')
  })
})

describe('convertSvgToComponent failures', () => {
  it('reports and rethrows when the component cannot be written', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const svgPath = path.join(tmpDir, 'arrow.svg')
    fs.writeFileSync(svgPath, MONOCHROME_SVG)
    const blockedDir = path.join(tmpDir, 'not-a-dir')
    fs.writeFileSync(blockedDir, 'file in the way')

    await expect(convertSvgToComponent(svgPath, blockedDir)).rejects.toThrow()
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('arrow.svg'), expect.any(String))
  })
})

describe('generateIndexFile module paths', () => {
  it('strips only the trailing .tsx extension', async () => {
    await generateIndexFile([{ outputFilename: 'Icon.tsxLike.tsx' }], tmpDir)

    const content = fs.readFileSync(path.join(tmpDir, 'index.ts'), 'utf-8')
    expect(content).toBe("export * from './Icon.tsxLike'\n")
  })
})
