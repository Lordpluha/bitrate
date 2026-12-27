import { describe, expect, it } from 'vitest'
import {
  colorsAreMonochrome,
  extractColors,
  extractColorsWithMapping,
  extractColorsWithOriginals,
  isMonochrome,
} from './color-detection.mjs'

/** Wraps a single path with the given attributes into a minimal SVG document. */
const svgPath = (attrs) => `<svg viewBox="0 0 24 24"><path ${attrs} d="M0 0"/></svg>`

/** Wraps gradient stops into a minimal SVG document. */
const svgStops = (stops) =>
  `<svg><defs><linearGradient id="g">${stops}</linearGradient></defs></svg>`

describe('colour value parsing', () => {
  it('trims surrounding whitespace before resolving a named colour', () => {
    expect([...extractColors(svgPath('fill=" red "'))]).toEqual(['#ff0000'])
  })

  it('parses rgb() with spaces before the parenthesis and before commas', () => {
    expect([...extractColors(svgPath('fill="rgb (10 ,22 ,33)"'))]).toEqual(['#0a1621'])
  })

  it('parses compact rgb() without spaces and multi-digit channels', () => {
    expect([...extractColors(svgPath('fill="rgb(1,22,133)"'))]).toEqual(['#011685'])
  })

  it('parses hsl() with spaces around the parenthesis and commas', () => {
    expect([...extractColors(svgPath('fill="hsl ( 120 ,100% ,50%)"'))]).toEqual(['#00ff00'])
  })

  it('parses compact hsl() without spaces', () => {
    expect([...extractColors(svgPath('fill="hsl(240,100%,50%)"'))]).toEqual(['#0000ff'])
  })

  it('keeps an unrecognised colour value as is', () => {
    expect([...extractColors(svgPath('fill="currentcolor"'))]).toEqual(['currentcolor'])
  })
})

describe('inline style paints', () => {
  it('reads fill and stroke written without a space after the colon', () => {
    const colors = extractColors(svgPath('style="fill :#00ff00;stroke :#ff00ff"'))
    expect([...colors]).toEqual(['#00ff00', '#ff00ff'])
  })

  it('stores the fill original lower-cased and trimmed', () => {
    const originals = extractColorsWithOriginals(svgPath('style="fill: Red "'))
    expect([...originals]).toEqual([['#ff0000', 'red']])
  })

  it('stores the stroke original lower-cased and trimmed', () => {
    const originals = extractColorsWithOriginals(svgPath('style="stroke: Blue "'))
    expect([...originals]).toEqual([['#0000ff', 'blue']])
  })
})

describe('gradient stops', () => {
  it('stores a stop-color attribute original lower-cased', () => {
    const originals = extractColorsWithOriginals(svgStops('<stop stop-color="RED"/>'))
    expect([...originals]).toEqual([['#ff0000', 'red']])
  })

  it('reads a stop style that follows other attributes', () => {
    const colors = extractColors(svgStops('<stop offset="1" style="stop-color: #445566"/>'))
    expect([...colors]).toEqual(['#445566'])
  })

  it('reads stop-color in a style written without a space after the colon', () => {
    const colors = extractColors(svgStops('<stop style="stop-color :#445566"/>'))
    expect([...colors]).toEqual(['#445566'])
  })

  it('stores the stop style original lower-cased and trimmed', () => {
    const originals = extractColorsWithOriginals(svgStops('<stop style="stop-color: Lime "/>'))
    expect([...originals]).toEqual([['#00ff00', 'lime']])
  })

  it('ignores a stop style without stop-color', () => {
    expect(extractColors(svgStops('<stop offset="0" style="stop-opacity: 1"/>')).size).toBe(0)
  })
})

describe('monochrome detection with several colours', () => {
  it('is not monochrome when black is followed by another colour', () => {
    expect(colorsAreMonochrome(new Set(['#000000', '#ff0000']))).toBe(false)
  })

  it('is not monochrome for an SVG painted in black and white', () => {
    expect(isMonochrome(svgPath('fill="#000000" stroke="#ffffff"'))).toBe(false)
  })
})

describe('extractColorsWithMapping defaults', () => {
  it('auto-names variables when no names are given', () => {
    const { mapping } = extractColorsWithMapping(svgPath('fill="#ff0000"'))
    expect([...mapping]).toEqual([['#ff0000', 'color1']])
  })
})
