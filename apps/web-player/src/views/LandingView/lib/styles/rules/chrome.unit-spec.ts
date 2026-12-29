import { describe, expect, it } from 'vitest'
import { CHROME } from './chrome'
import { BUTTON_FOCUS_RING, FOCUS_RING } from './focus'

const utilitiesOf = (marker: string) =>
  CHROME.filter(([m]) => m === marker).map(([, u]) => u)

describe('CHROME', () => {
  it('styles every chrome element the landing markup marks', () => {
    expect(new Set(CHROME.map(([marker]) => marker))).toEqual(
      new Set([
        'top',
        'brand',
        'mark',
        'brand-name',
        'nav',
        'top-actions',
        'top-icon',
        'top-lang',
        'top-lang-globe',
        'top-lang-chev',
        'top-cta',
        'themes',
        'btn',
        'btn-primary',
        'btn-ghost',
        'btn-sm',
        'btn-xs',
        'live',
        'prog',
        'bands',
        'legend',
        'cur-pill',
        'cur-scrub',
        'dots',
        'line',
        'rail-nav',
        'counter',
        'rail',
      ]),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of CHROME) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('keeps the header fixed on top while letting its children take clicks', () => {
    const top = utilitiesOf('top').join(' ').split(' ')

    expect(top).toContain('fixed')
    expect(top).toContain('pointer-events-none')
    expect(top).toContain('[&_>_*]:pointer-events-auto')
  })

  it('gives buttons, the theme switch and the scene dots a focus ring', () => {
    expect(utilitiesOf('btn')).toContain(FOCUS_RING)
    expect(utilitiesOf('themes')).toContain(BUTTON_FOCUS_RING)
    expect(utilitiesOf('dots')).toContain(BUTTON_FOCUS_RING)
  })

  it('keeps the scene dots on screen above the scenes', () => {
    const dots = utilitiesOf('dots').join(' ').split(' ')

    expect(dots).toContain('fixed')
    expect(dots).toContain('z-[40]')
  })
})
