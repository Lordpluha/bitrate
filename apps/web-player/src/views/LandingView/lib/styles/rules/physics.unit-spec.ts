import { describe, expect, it } from 'vitest'
import { PHYSICS } from './physics'

const tokensOf = (marker: string) =>
  PHYSICS.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('PHYSICS', () => {
  it('styles every interactive physics zone', () => {
    expect(new Set(PHYSICS.map(([marker]) => marker))).toEqual(
      new Set([
        'drag-zone',
        'pit',
        'jar',
        'jar-shine',
        'jar-lid',
        'jar-hint',
        'jar-controls',
        'jar-footer',
        'loose',
        'ball',
        'hc',
        'row',
        'links',
        'stats',
        '#cradleSlot',
        'cradle-hint',
      ]),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of PHYSICS) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('shows a grab cursor on drag zones, grabbing while pressed', () => {
    const zone = tokensOf('drag-zone')

    expect(zone).toContain('touch-none')
    expect(zone).toContain('[html:not(.has-cursor)_&]:cursor-grab')
    expect(zone).toContain('[html:not(.has-cursor)_&:active]:cursor-grabbing')
  })

  it('keeps the pit open with a floor line under it', () => {
    const pit = tokensOf('pit')

    expect(pit).toContain('overflow-visible')
    expect(pit).toContain('[&::after]:h-[2px]')
    expect(pit).toContain('[&::after]:opacity-[0.6]')
  })
})

describe('PHYSICS jar', () => {
  it('draws the jar as a draggable glass body with a rim lip', () => {
    const jar = tokensOf('jar')

    expect(jar).toContain('absolute')
    expect(jar).toContain('rounded-[0_0_64px_64px]')
    expect(jar).toContain('[&::before]:top-[-8px]')
    expect(jar).toContain('[&::before]:rounded-[8px]')
  })

  it('adds a shine stripe to the glass', () => {
    const shine = tokensOf('jar-shine')

    expect(shine).toContain('w-[7%]')
    expect(shine).toContain('rounded-[999px]')
  })

  it('draws the lid with a knurled band, a shine and a focus ring', () => {
    const lid = tokensOf('jar-lid')

    expect(lid).toContain('rounded-[8px_8px_5px_5px]')
    expect(lid).toContain('[&::after]:inset-[22%_0_14%]')
    expect(lid).toContain('[&::after]:[background-position-x:var(--twist,0px)]')
    expect(lid).toContain('[&::before]:inset-0')
    expect(lid).toContain('[&::before]:pointer-events-none')
    expect(lid).toContain('focus-visible:outline-2')
    expect(lid).toContain('focus-visible:outline-offset-4')
  })

  it('lets the hint, controls and footer hide', () => {
    const hint = tokensOf('jar-hint')
    const controls = tokensOf('jar-controls')
    const footer = tokensOf('jar-footer')

    expect(hint).toContain('pointer-events-none')
    expect(hint).toContain('[&[hidden]]:hidden')
    expect(controls).toContain('flex-wrap')
    expect(controls).toContain('motion-reduce:hidden')
    expect(footer).toContain('[&:hover]:underline')
    expect(footer).toContain('[&[hidden]]:hidden')
  })
})

describe('PHYSICS balls and hover card', () => {
  it('puts loose balls on one fixed layer that lets clicks through', () => {
    const loose = tokensOf('loose')

    expect(loose).toContain('fixed')
    expect(loose).toContain('z-[30]')
    expect(loose).toContain('pointer-events-none')
  })

  it('draws balls as round grabbable bubbles', () => {
    const ball = tokensOf('ball')

    expect(ball).toContain('rounded-[50%]')
    expect(ball).toContain('select-none')
    expect(ball).toContain('z-[2]')
    expect(ball).toContain('pointer-events-auto')
    expect(ball).toContain('[html:not(.has-cursor)_&:active]:cursor-grabbing')
  })

  it('styles person, tech and hot balls differently', () => {
    const ball = tokensOf('ball')

    expect(ball).toContain('[&.person]:[font-size:44px]')
    expect(ball).toContain('[&.person]:[outline-offset:-3px]')
    expect(ball).toContain('[&.tech]:[font-size:12px]')
    expect(ball).toContain('[&.tech]:p-[4px]')
    expect(ball).toContain('[&.hot]:[outline:2px_solid_var(--accent)]')
    expect(ball).toContain('[&.hot]:[outline-offset:2px]')
  })

  it('hides the hover card until it is open', () => {
    const hc = tokensOf('hc')

    expect(hc).toContain('w-[290px]')
    expect(hc).toContain('pointer-events-none')
    expect(hc).toContain('opacity-[0]')
    expect(hc).toContain('[&.open]:pointer-events-auto')
    expect(hc).toContain('[&.open]:opacity-[1]')
    expect(hc).toContain('[&.open]:[scale:1]')
  })

  it('lays out the hover card row and links', () => {
    expect(tokensOf('row')).toContain('[.hc_&]:items-start')
    const links = tokensOf('links')

    expect(links).toContain('[.hc_&]:flex')
    expect(links).toContain('[.hc_&]:gap-[8px]')
  })

  it('spaces the stats row', () => {
    const stats = tokensOf('stats')

    expect(stats).toContain('flex')
    expect(stats).toContain('gap-[26px]')
  })
})

describe('PHYSICS cradle', () => {
  it('lets clicks through the cradle slot to its scene', () => {
    expect(tokensOf('#cradleSlot')).toContain('pointer-events-none')
  })

  it('places the cradle hint above the slot and hides it with reduced motion', () => {
    const hint = tokensOf('cradle-hint')

    expect(hint).toContain('top-[-58px]')
    expect(hint).toContain('text-muted-foreground')
    expect(hint).toContain('motion-reduce:hidden')
  })
})
