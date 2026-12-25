import { describe, expect, it } from 'vitest'
import { PRIMITIVES } from './primitives'

const utilitiesOf = (marker: string) =>
  PRIMITIVES.filter(([m]) => m === marker)
    .map(([, u]) => u)
    .join(' ')
    .split(' ')

describe('PRIMITIVES', () => {
  it('styles every shared primitive the landing markup marks', () => {
    expect(new Set(PRIMITIVES.map(([marker]) => marker))).toEqual(
      new Set([
        'scene',
        'board',
        'abs',
        'persp',
        'pos',
        'eyebrow',
        'label',
        'disc',
        'sig',
        'h',
        'h72',
        'h80',
        'h56',
        'h48',
        'h54',
        'line',
        'hl',
        'char',
        'lede',
        'ctas',
        'win',
        'card',
        'soft',
        'wbar',
        'dots3',
        'live',
        'grow',
        'row',
        'col',
        't-title',
        't-meta',
        'mono',
        'cv',
        'cv1',
        'cv2',
        'cv3',
        'cv4',
        'cv5',
        'art',
        'prog',
        'times',
        'transport',
        'playbtn',
        'pill',
        'chip',
        'av',
        'avs',
        'medal',
        'num',
        'spec',
        'wave',
      ]),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of PRIMITIVES) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('hides scenes until active, static or tall', () => {
    const scene = utilitiesOf('scene')

    expect(scene).toContain('invisible')
    expect(scene).toContain('[&.is-active]:visible')
    expect(scene).toContain('[.is-static_&]:visible')
    expect(scene).toContain('[.is-tall_&]:visible')
  })

  it('positions absolute boxes from their custom properties, height only when set', () => {
    expect(utilitiesOf('abs')).toEqual(
      expect.arrayContaining([
        'absolute',
        'top-[calc(var(--y)_*_1px)]',
        '[&[style*=--h]]:h-[calc(var(--h)_*_1px)]',
      ]),
    )
  })

  it('turns highlight gradients off for split text', () => {
    expect(utilitiesOf('hl')).toContain('[&.split]:[background:none]')
  })

  it('shrinks small covers and ledes', () => {
    expect(utilitiesOf('cv')).toContain('[&.s]:w-[40px]')
    expect(utilitiesOf('lede')).toContain('[&.s]:[font-size:18px]')
  })

  it('gives each pill tone its own colours in both themes', () => {
    const pill = utilitiesOf('pill')

    expect(pill).toContain('[&.info]:text-info-text')
    expect(pill).toContain('[&.ok]:text-success-text')
    expect(pill).toContain('[&.acc]:bg-primary')
    expect(pill).toContain('[.light_&.info]:bg-info-surface')
    expect(pill).toContain('[.light_&.ok]:bg-success-surface')
  })

  it('sizes avatars by context and overlaps stacked ones', () => {
    const av = utilitiesOf('av')

    expect(av).toContain('w-[28px]')
    expect(av).toContain('[.node_&]:w-[40px]')
    expect(av).toContain('[.listeners_&]:w-[32px]')
    expect(av).toContain('[.hc_&]:w-[48px]')
    expect(av).toContain('[.avs_.av_+_&]:ml-[-8px]')
  })

  it('stretches canvas visualisers to fill their box', () => {
    expect(utilitiesOf('spec')).toContain('[&:is(canvas)]:w-full')
    expect(utilitiesOf('wave')).toContain('[&:is(canvas)]:h-full')
  })
})
