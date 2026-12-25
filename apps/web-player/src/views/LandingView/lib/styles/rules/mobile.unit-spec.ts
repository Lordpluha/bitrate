import { describe, expect, it } from 'vitest'
import { MOBILE } from './mobile'

type Expectation = readonly [what: string, marker: string, token: string]

const hasToken = (marker: string, token: string) =>
  MOBILE.some(([m, u]) => m === marker && u.split(' ').includes(token))

const HEADER: readonly Expectation[] = [
  ['shrinks the landing text', 'landing', 'max-[820px]:[font-size:13px]'],
  ['hides the section nav', 'nav', 'max-[820px]:hidden'],
  ['tightens the header actions', 'top-actions', 'max-[820px]:gap-[6px]'],
  [
    'keeps the brand name for screen readers only',
    'brand-name',
    'max-[560px]:sr-only',
  ],
  [
    'drops the GitHub link on narrow phones',
    'top-github',
    'max-[560px]:hidden',
  ],
  ['tightens the language switch', 'top-lang', 'max-[820px]:gap-[4px]'],
  ['drops the language globe', 'top-lang-globe', 'max-[560px]:hidden'],
  [
    'drops the header button icon on tiny phones',
    'top-cta',
    'max-[400px]:[&_.i]:hidden',
  ],
  [
    'turns theme buttons into swatches',
    'themes',
    'max-[560px]:[&_button]:[font-size:0]',
  ],
  [
    'paints the dark swatch',
    'themes',
    'max-[560px]:[&_button[data-theme=dark]::before]:bg-neutral-900',
  ],
  ['pads the theme buttons', 'themes', 'max-[820px]:[&_button]:p-[6px_8px]'],
  ['hides the scene dots', 'dots', 'max-[820px]:hidden'],
  [
    'hides ghost header button labels',
    'label',
    'max-[820px]:[.top_.btn-ghost_&]:hidden',
  ],
]

const LAYOUT: readonly Expectation[] = [
  ['pads each scene', 'scene', 'max-[820px]:p-[84px_16px_64px]'],
  ['stacks the board in a column', 'board', 'max-[820px]:flex-col'],
  ['unpins absolutely placed blocks', 'abs', 'max-[820px]:static!'],
  ['unpins positioned blocks', 'pos', 'max-[820px]:static!'],
  ['hides desktop-only blocks', 'd-only', 'max-[820px]:hidden!'],
  ['scales the 72px heading', 'h72', 'max-[820px]:[font-size:36px]'],
  ['scales the 80px heading', 'h80', 'max-[820px]:[font-size:36px]'],
  ['scales the 56px heading', 'h56', 'max-[820px]:[font-size:32px]'],
  ['scales the 54px heading', 'h54', 'max-[820px]:[font-size:32px]'],
  ['scales the 48px heading', 'h48', 'max-[820px]:[font-size:29px]'],
  ['scales the lede', 'lede', 'max-[820px]:[&.s]:[font-size:15px]'],
  ['stacks the calls to action', 'ctas', 'max-[820px]:flex-col'],
  ['keeps buttons inside the screen', 'btn', 'max-[820px]:max-w-full'],
  [
    'makes call-to-action buttons full width',
    'btn',
    'max-[820px]:[.ctas_&]:w-full',
  ],
  ['straightens windows', 'win', 'max-[820px]:[transform:none]!'],
  ['straightens cards', 'card', 'max-[820px]:[transform:none]!'],
  ['caps fitted blocks', 'm-fit', 'max-[820px]:max-h-[38vh]'],
  [
    'lets fitted windows size to content',
    'win',
    'max-[820px]:[&.m-fit]:h-auto!',
  ],
  [
    'narrows list rows to three columns',
    'lrow',
    'max-[820px]:grid-cols-[26px_40px_1fr]',
  ],
  [
    'hides extra list row cells',
    'lrow',
    'max-[820px]:[&_>_:nth-child(n_+_4)]:hidden',
  ],
  ['sizes the drag zone', 'drag-zone', 'max-[820px]:h-[46vh]!'],
  [
    'fits the health panel to the gutter',
    'hpanel',
    'max-[820px]:w-[calc(100vw_-_32px)]',
  ],
  [
    'fits the bottom panel to the gutter',
    'b-panel',
    'max-[820px]:w-[calc(100vw_-_32px)]',
  ],
  [
    'fits the goo blob to the screen',
    'goo',
    'max-[820px]:w-[calc(100vw_-_16px)]',
  ],
  ['tightens health rows', 'hrow', 'max-[820px]:gap-[10px]'],
  ['shortens the cradle', '#cradleSlot', 'max-[820px]:h-[26vh]!'],
  [
    'sizes every scene box by its border',
    'scene',
    'max-[820px]:[&_*::after]:box-border',
  ],
  [
    'pads scenes around the safe areas',
    'scene',
    'max-[820px]:p-[calc(env(safe-area-inset-top,0px)_+_76px)_16px_calc(env(safe-area-inset-bottom,0px)_+_84px)]',
  ],
  [
    'centres the board safely',
    'board',
    'max-[820px]:[justify-content:safe_center]',
  ],
  [
    'keeps board children within the width',
    'board',
    'max-[820px]:[&_>_*]:max-w-full',
  ],
  ['pads call-to-action buttons', 'btn', 'max-[820px]:[.ctas_&]:p-[0_18px]'],
  [
    'lets the drag zone fill the rest',
    'drag-zone',
    'max-[820px]:min-h-[200px]',
  ],
  ['lets the cradle fill the rest', '#cradleSlot', 'max-[820px]:max-h-[240px]'],
  ['rounds the pit', 'pit', 'max-[820px]:rounded-[20px]'],
  ['dims the particle stage', '#stage', 'max-[820px]:opacity-[0.5]'],
  [
    'lifts the counter over the safe area',
    'counter',
    'max-[820px]:bottom-[calc(env(safe-area-inset-bottom,0px)_+_28px)]!',
  ],
]

const FOOTER: readonly Expectation[] = [
  ['wraps the footer', 'footer', 'max-[820px]:flex-wrap'],
  [
    'wraps the footer links row',
    'row',
    'max-[820px]:[.footer_>_&:last-child]:w-full',
  ],
  [
    'keeps footer links on one line',
    'ulink',
    'max-[820px]:[.footer_&]:whitespace-nowrap',
  ],
  ['shrinks the health pill', 'hpill', 'max-[820px]:h-[32px]'],
  [
    'caps the health panel height',
    'hpanel',
    'max-[820px]:max-h-[calc(100vh_-_200px)]',
  ],
  [
    'stops the live dot pulsing when motion is reduced',
    'live',
    'motion-reduce:[&_i]:animate-[none]',
  ],
]

describe('MOBILE', () => {
  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of MOBILE) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it.each(HEADER)('header: %s', (_what, marker, token) => {
    expect(hasToken(marker, token)).toBe(true)
  })

  it.each(LAYOUT)('layout: %s', (_what, marker, token) => {
    expect(hasToken(marker, token)).toBe(true)
  })

  it.each(FOOTER)('footer: %s', (_what, marker, token) => {
    expect(hasToken(marker, token)).toBe(true)
  })
})
