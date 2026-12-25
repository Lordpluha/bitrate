import { describe, expect, it } from 'vitest'
import { CURSOR } from './cursor'

const tokensOf = (marker: string) =>
  CURSOR.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('CURSOR', () => {
  it('styles every part of the Signal cursor', () => {
    expect(new Set(CURSOR.map(([marker]) => marker))).toEqual(
      new Set([
        'cur',
        'cur-dot',
        'cur-ring',
        'cur-arrows',
        'cur-ban',
        'cur-pill',
        'cur-beam',
        'cur-scrub',
      ]),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of CURSOR) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('keeps the cursor above everything without catching pointer events', () => {
    const cur = tokensOf('cur')

    expect(cur).toContain('fixed')
    expect(cur).toContain('z-[9999]')
    expect(cur).toContain('pointer-events-none')
    expect(cur).toContain('[&_>_*]:pointer-events-none')
  })

  it('hides every part while hidden or out of the window', () => {
    const cur = tokensOf('cur')

    expect(cur).toContain('[&.m-hide_>_*]:opacity-[0]')
    expect(cur).toContain('[&.is-out_>_*]:opacity-[0]!')
  })

  it('shows the matching glyph for each cursor mode', () => {
    expect(tokensOf('cur-arrows')).toContain('[.cur.m-drag_&]:opacity-[1]')
    expect(tokensOf('cur-ban')).toContain('[.cur.m-disabled_&]:opacity-[1]')
    expect(tokensOf('cur-pill')).toContain('[.cur.m-play_&]:opacity-[1]')
    expect(tokensOf('cur-beam')).toContain('[.cur.m-text_&]:opacity-[1]')
    expect(tokensOf('cur-scrub')).toContain('[.cur.m-scrub_&]:opacity-[1]')
  })

  it('hides the dot and ring while a mode glyph replaces them', () => {
    for (const marker of ['cur-dot', 'cur-ring']) {
      const tokens = tokensOf(marker)
      expect(tokens).toContain('[.cur.m-play_&]:opacity-[0]')
      expect(tokens).toContain('[.cur.m-text_&]:opacity-[0]')
      expect(tokens).toContain('[.cur.m-scrub_&]:opacity-[0]')
    }
    expect(tokensOf('cur-dot')).toContain('[.cur.m-hover_&]:opacity-[0]')
  })

  it('shrinks the ring and pill on press', () => {
    expect(tokensOf('cur-ring')).toContain('[.cur.is-press_&]:[scale:0.75]')
    expect(tokensOf('cur-pill')).toContain('[.cur.is-press_&]:[scale:0.9]')
  })
})
