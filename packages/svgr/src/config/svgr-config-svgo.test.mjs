import { transform } from '@svgr/core'
import { describe, expect, it } from 'vitest'
import { createSvgrConfig } from './svgr-config.mjs'

const prefixOf = (isMonochrome) =>
  createSvgrConfig(isMonochrome).svgoConfig.plugins.find((p) => p.name === 'prefixIds').params

const render = (svg, isMonochrome, filePath) =>
  transform(
    svg,
    { ...createSvgrConfig(isMonochrome), componentName: 'Icon' },
    { componentName: 'Icon', filePath },
  )

const GRADIENT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <defs><linearGradient id="very-long-gradient-name"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="#00ff00"/></linearGradient></defs>
  <path id="unused-path-identifier" fill="url(#very-long-gradient-name)" d="M0 0h24v24H0z"/>
</svg>`

describe('createSvgrConfig svgo prefixIds', () => {
  it('derives the id prefix from the SVG file name, without extension or unsafe characters', () => {
    for (const isMonochrome of [true, false]) {
      const { prefix, delim } = prefixOf(isMonochrome)
      expect(prefix(null, { path: '/icons/sub/my icon!@2x.svg' })).toBe('myicon2x')
      expect(prefix(null, { path: 'arrow-left_v2.svg' })).toBe('arrow-left_v2')
      expect(delim).toBe('-')
    }
  })

  it('falls back to "svg" when svgo gives no file path', () => {
    const { prefix } = prefixOf(false)
    expect(prefix(null, undefined)).toBe('svg')
    expect(prefix(null, {})).toBe('svg')
  })

  it('prefixes ids in the transformed output with the file name', async () => {
    const code = await render(GRADIENT_SVG, false, '/icons/brand-logo.svg')
    expect(code).toMatch(/id="brand-logo-[\w-]+"/)
    expect(code).toMatch(/url\(#brand-logo-[\w-]+\)/)
  })

  it('removes unused ids and shortens referenced ones (cleanupIds)', async () => {
    const code = await render(GRADIENT_SVG, false, '/icons/brand-logo.svg')
    expect(code).not.toContain('unused-path-identifier')
    expect(code).not.toContain('very-long-gradient-name')
  })
})

describe('createSvgrConfig plugin list per mode', () => {
  it('passes non-preset plugins through unchanged for multicolor icons', () => {
    const mono = createSvgrConfig(true).svgoConfig.plugins
    const multi = createSvgrConfig(false).svgoConfig.plugins
    const removeAttrs = (plugins) => plugins.find((p) => p.name === 'removeAttrs')
    expect(removeAttrs(multi)).toEqual(removeAttrs(mono))
    const prefixIds = multi.find((p) => p.name === 'prefixIds')
    expect(Object.keys(prefixIds.params).sort()).toEqual(['delim', 'prefix'])
  })
})

describe('createSvgrConfig icon sizing', () => {
  it('renders the component at 1em so it scales with the font size', async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>'
    for (const isMonochrome of [true, false]) {
      const code = await render(svg, isMonochrome, '/icons/box.svg')
      expect(code).toContain('width="1em"')
      expect(code).toContain('height="1em"')
    }
  })
})
