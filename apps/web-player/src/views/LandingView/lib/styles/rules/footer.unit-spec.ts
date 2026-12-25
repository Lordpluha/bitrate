import { describe, expect, it } from 'vitest'
import { FOOTER_LINKS } from './footer'

const tokensOf = (marker: string) =>
  FOOTER_LINKS.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('FOOTER_LINKS', () => {
  it('styles every footer, stats, trust and FAQ element', () => {
    expect(new Set(FOOTER_LINKS.map(([marker]) => marker))).toEqual(
      new Set([
        'ulink',
        'hstats',
        'trust',
        'trust-gh',
        'f-brand',
        'f-gh',
        'try-link',
        'faq-list',
        'faq-item',
        'faq-chev',
        'faq-link',
      ]),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of FOOTER_LINKS) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('reveals the link underline on hover and focus from the chosen side', () => {
    const ulink = tokensOf('ulink')

    expect(ulink).toContain('no-underline')
    expect(ulink).toContain('[&::after]:[transform:scaleX(0)]')
    expect(ulink).toContain('[&:hover::after]:[transform:scaleX(1)]')
    expect(ulink).toContain('[&:focus-visible::after]:[transform:scaleX(1)]')
    expect(ulink).toContain('[&:hover]:text-foreground')
    expect(ulink).toContain('[&.u-right::after]:origin-[right]')
    expect(ulink).toContain('[&.u-center::after]:origin-[center]')
  })

  it('stacks each stat number over its caption with hairlines between', () => {
    const stats = tokensOf('hstats')

    expect(stats).toContain('flex')
    expect(stats).toContain('[&_>_div]:flex-col-reverse')
    expect(stats).toContain('[&_dd]:[font-variant-numeric:tabular-nums]')
    expect(stats).toContain('[&_dt]:uppercase')
    expect(stats).toContain('max-[820px]:[&_dd]:[font-size:22px]')
  })

  it('separates the trust line items with small dots', () => {
    expect(tokensOf('trust')).toContain('flex-wrap')
    expect(tokensOf('trust')).toContain('[&_>_i]:rounded-[50%]')
    expect(tokensOf('trust-gh')).toContain('inline-flex')
  })

  it('keeps the footer brand in the foreground colour', () => {
    const brand = tokensOf('f-brand')

    expect(brand).toContain('[.footer_&]:text-foreground')
    expect(brand).toContain('[&_svg]:w-[26px]')
    expect(tokensOf('f-gh')).toContain('inline-flex')
  })

  it('gives the secondary call to action room for a thumb', () => {
    expect(tokensOf('try-link')).toContain('min-h-[44px]')
  })

  it('turns the FAQ arrow when a row opens and rings focused rows', () => {
    expect(tokensOf('faq-chev')).toContain(
      '[details[open]_&]:[transform:rotate(-90deg)]',
    )
    const item = tokensOf('faq-item')
    expect(item).toContain('[&:last-child]:border-b-0')
    expect(item).toContain('[&>summary]:list-none')
    expect(item).toContain('[&>summary:focus-visible]:outline-2')
    expect(item).toContain('[&>p]:text-muted-foreground')
    expect(tokensOf('faq-list')).toContain('overflow-y-auto')
    expect(tokensOf('faq-link')).toEqual(['text-accent'])
  })
})
