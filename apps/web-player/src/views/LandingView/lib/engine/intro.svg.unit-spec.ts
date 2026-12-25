import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lc } from '../styles/lc'
import { playIntro } from './intro'
import {
  addLogo,
  installSvgGeometry,
  introContext,
  LEN,
  SPINE_A,
  SPINE_B,
} from './intro.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./intro.fixture')
  return { gsap: fakeGsap }
})

const BRAND = [
  ['0', '#490AE5'],
  ['.22', '#5515EF'],
  ['.45', '#6824F8'],
  ['.65', '#8037FB'],
  ['.82', '#9E4EFB'],
  ['1', '#C060FA'],
]

let undo: () => void
let svg: SVGSVGElement

beforeEach(() => {
  undo = installSvgGeometry()
  addLogo()
  const { ctx, el } = introContext()
  void playIntro(ctx)
  const drawn = el.querySelector('svg')
  if (!drawn) throw new Error('no svg drawn')
  svg = drawn
})

afterEach(() => {
  undo()
})

const attrs = (el: Element | null | undefined) =>
  Object.fromEntries(
    [...(el?.attributes ?? [])].map((a) => [a.name, a.value] as const),
  )

const stops = (id: string) =>
  [...svg.querySelectorAll(`#${id} stop`)].map((s) => [
    Number(s.getAttribute('offset')),
    s.getAttribute('stop-color'),
  ])

const brand = (flip: boolean) =>
  BRAND.map(([o, c]) => [flip ? 1 - Number(o) : Number(o), c])

describe('drawLogo markup', () => {
  it('fills the canvas with one hidden svg of six layers', () => {
    expect(attrs(svg)).toMatchObject({
      class: lc('ll-draw'),
      width: '100%',
      height: '100%',
      'aria-hidden': 'true',
    })
    expect([...svg.children].map((c) => c.tagName)).toEqual([
      'defs',
      'g',
      'path',
      'path',
      'path',
      'circle',
    ])
    expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg')
  })

  it('defines the brand gradient across the mark', () => {
    const lg = svg.querySelector('#lg-intro')
    expect(lg?.tagName).toBe('linearGradient')
    expect(attrs(lg)).toMatchObject({
      gradientUnits: 'userSpaceOnUse',
      x1: '371',
      y1: '0',
      x2: '1166',
      y2: '0',
    })
    expect(stops('lg-intro')).toEqual(brand(false))
  })

  it('runs the lead ribbon gradient backwards and the out ribbon forwards', () => {
    expect(svg.querySelector('#gi-intro')?.getAttribute('gradientUnits')).toBe(
      'userSpaceOnUse',
    )
    const lead = stops('gi-intro')
    const expected = brand(true).reverse()
    expect(lead.map(([, c]) => c)).toEqual(expected.map(([, c]) => c))
    lead.forEach(([o], i) => {
      expect(o).toBeCloseTo(Number(expected[i]?.[0]), 10)
    })
    expect(stops('go-intro')).toEqual(brand(false))
  })

  it('masks the mark with two dashed spines', () => {
    const mask = svg.querySelector('mask')
    expect(attrs(mask)).toEqual({
      id: 'lm-intro',
      maskUnits: 'userSpaceOnUse',
      x: '-100000',
      y: '-100000',
      width: '200000',
      height: '200000',
    })
    const spines = [...(mask?.querySelectorAll('path') ?? [])]
    expect(spines.map((s) => s.getAttribute('d'))).toEqual([SPINE_A, SPINE_B])
    for (const s of spines)
      expect(attrs(s)).toMatchObject({
        fill: 'none',
        stroke: 'white',
        'stroke-width': '150',
        'stroke-linecap': 'round',
      })
    expect(spines.map((s) => s.getAttribute('stroke-dasharray'))).toEqual([
      `${LEN.spineA} ${LEN.spineA}`,
      `${LEN.spineB} ${LEN.spineB}`,
    ])
  })

  it('stacks a faint mark, the masked mark and the outline trace', () => {
    const mark = svg.querySelector(':scope > g')
    expect(mark?.getAttribute('class')).toBe(lc('mark'))
    const uses = [...(mark?.querySelectorAll('use') ?? [])].map(attrs)
    expect(uses).toEqual([
      { href: '#bitrate-logo', fill: 'url(#lg-intro)', opacity: '.07' },
      { href: '#bitrate-logo', fill: 'url(#lg-intro)', mask: 'url(#lm-intro)' },
      {
        href: '#bitrate-logo',
        fill: 'none',
        stroke: 'white',
        'stroke-width': '6',
        opacity: '0',
        'stroke-dasharray': `${LEN.logo * 0.12} ${LEN.logo}`,
      },
    ])
  })

  it('draws two gradient ribbons, an invisible route and the pen head', () => {
    const [lead, out, route] = svg.querySelectorAll(':scope > path')
    expect(attrs(lead)).toMatchObject({
      fill: 'none',
      stroke: 'url(#gi-intro)',
      'stroke-width': '118',
      'stroke-dasharray': `${LEN.lead} ${LEN.lead}`,
    })
    expect(attrs(out)).toMatchObject({
      fill: 'none',
      stroke: 'url(#go-intro)',
      'stroke-width': '118',
      'stroke-dasharray': `${LEN.out} ${LEN.out}`,
    })
    expect(attrs(route)).toMatchObject({ fill: 'none', stroke: 'none' })
    expect(attrs(svg.querySelector('circle'))).toMatchObject({
      class: lc('head'),
      r: '46',
      fill: 'var(--color-purple-200)',
      opacity: '0',
    })
  })
})
