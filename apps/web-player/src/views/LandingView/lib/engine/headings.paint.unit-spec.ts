import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountHeadingsHarness } from './headings.fixture'
import type { PaletteToken } from './palette'

const colors = new Map<PaletteToken, string>()

vi.mock('./palette', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./palette')>()
  return { ...actual, token: (name: PaletteToken) => colors.get(name) ?? '' }
})

const setColors = () => {
  colors.clear()
  colors.set('purple-500', 'rgb(0, 0, 0)')
  colors.set('purple-400', 'rgb(10, 10, 10)')
  colors.set('magenta-500', 'rgb(120, 120, 120)')
  colors.set('blue-600', 'rgb(200, 200, 200)')
  colors.set('blue-400', 'rgb(240, 240, 240)')
}

let teardown = () => {}
beforeEach(setColors)
afterEach(() => {
  teardown()
  document.documentElement.classList.remove('light')
})

/** Mounts a line whose highlight word is `word` and returns that highlight. */
const mountHighlight = (word: string) => {
  const h = mountHeadingsHarness(
    `<div class="line"><span>A <em class="hl">${word}</em></span></div>`,
  )
  teardown = h.teardown
  const hl = h.root.querySelector('.hl')
  if (!(hl instanceof HTMLElement)) throw new Error('highlight missing')
  return { ...h, hl }
}

const charColors = (hl: Element) =>
  [...hl.querySelectorAll('.char')].map((c) =>
    c instanceof HTMLElement ? c.style.color : '',
  )

const grey = (v: number) => `rgb(${v}, ${v}, ${v})`

describe('mountHeadings: highlight gradient', () => {
  it('ramps light-theme letters from violet through magenta (at 60%) to blue', () => {
    document.documentElement.classList.add('light')
    const { hl } = mountHighlight('abcdef')
    expect(hl.classList.contains('split')).toBe(true)
    expect(charColors(hl)).toEqual([0, 40, 80, 120, 160, 200].map(grey))
  })

  it('uses the lighter dark-theme ramp', () => {
    const { hl } = mountHighlight('abcdef')
    expect(charColors(hl)).toEqual([10, 47, 83, 120, 180, 240].map(grey))
  })

  it('paints a single-letter highlight in the first ramp colour', () => {
    const { hl } = mountHighlight('x')
    expect(charColors(hl)).toEqual([grey(10)])
  })

  it.each<PaletteToken>(['purple-400', 'magenta-500', 'blue-400'])(
    'paints nothing while the %s token is unresolved',
    (missing) => {
      colors.delete(missing)
      const { hl } = mountHighlight('ab')
      expect(hl.classList.contains('split')).toBe(false)
      expect(charColors(hl)).toEqual(['', ''])
    },
  )

  it('repaints for the current theme when paint is called again', () => {
    const { hl, api } = mountHighlight('ab')
    document.documentElement.classList.add('light')
    api.paint()
    expect(charColors(hl)).toEqual([grey(0), grey(200)])
  })
})
