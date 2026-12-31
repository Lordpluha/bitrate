import { describe, expect, it } from 'vitest'
import { PHONE } from './phone'

type Expectation = readonly [what: string, marker: string, token: string]

const hasToken = (marker: string, token: string) =>
  PHONE.some(([m, u]) => m === marker && u.split(' ').includes(token))

const EXPECTATIONS: readonly Expectation[] = [
  [
    'leaves room for the header and the bottom bar',
    'scene',
    'max-[820px]:p-[calc(env(safe-area-inset-top,0px)_+_68px)_16px_calc(env(safe-area-inset-bottom,0px)_+_92px)]!',
  ],
  [
    'starts a board with a main block at the top',
    'board',
    'max-[820px]:[&:has(.scene-block,.scene-fill)]:justify-start!',
  ],
  [
    'lets the main block take the height left',
    'scene-block',
    'max-[820px]:min-h-[180px]',
  ],
  [
    'scrolls the main block on its own',
    'scene-block',
    'max-[820px]:[&>section]:overflow-y-auto!',
  ],
  [
    'lets a filling block take the height left',
    'scene-fill',
    'max-[820px]:min-h-[160px]',
  ],
  ['hides the header button', 'top-cta', 'max-[820px]:hidden!'],
  ['hides the scene counter', 'counter', 'max-[820px]:hidden!'],
  ['hides the try link', 'try-link', 'max-[820px]:hidden!'],
  ['shows the bottom bar only on phones', 'm-bar', 'max-[820px]:flex'],
  [
    'slides the bar out on the hero',
    'm-bar',
    '[.landing[data-scene=hero]_&]:translate-y-[140%]',
  ],
  [
    'hides the bar on the static landing',
    'm-bar',
    '[.landing.is-static_&]:hidden',
  ],
  ['gives the bar button a thumb-sized height', 'm-bar-cta', 'h-[48px]!'],
  [
    'turns the next arrow downwards',
    'm-bar-next',
    '[&_.i]:[transform:rotate(90deg)]',
  ],
  [
    'raises the support button above the bar',
    'support-fab',
    'max-[820px]:w-[46px]!',
  ],
  ['enlarges the theme swatches', 'themes', 'max-[560px]:[&_button]:w-[36px]!'],
  [
    'hides the support button where the bar shows',
    'support-fab',
    'max-[820px]:[.landing[data-scene]:not([data-scene=hero]):not([data-scene=cta])_&]:hidden!',
  ],
  ['leaves out phone-hidden blocks', 'm-hide', 'max-[820px]:hidden!'],
  ['sets a button column as a row', 'm-row', 'max-[820px]:flex-row!'],
  ['hides the goo blob', 'goo', 'max-[820px]:hidden!'],
  ['paints the status panel without the blob', 'hpanel', 'max-[820px]:bg-card'],
  ['frees the status panel from the pill', 'health', 'max-[820px]:static'],
  ['opens the status panel from the footer', 'footer', 'max-[820px]:relative'],
  ['shrinks the final heading', 'h80', 'max-[820px]:[font-size:32px]!'],
  [
    'drops the cradle on short phones',
    '#cradleSlot',
    'max-[820px]:[@media(max-height:700px)]:hidden!',
  ],
]

describe('PHONE', () => {
  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of PHONE) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it.each(EXPECTATIONS)('%s', (_what, marker, token) => {
    expect(hasToken(marker, token)).toBe(true)
  })

  it('keeps the bottom bar hidden on wider screens', () => {
    const bar = PHONE.filter(([m]) => m === 'm-bar').flatMap(([, u]) =>
      u.split(' '),
    )

    expect(bar).toContain('hidden')
    expect(bar).toContain('fixed')
  })
})
