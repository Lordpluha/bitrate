import { describe, expect, it } from 'vitest'
import { PARTNER_MARKS } from './marks'

describe('PARTNER_MARKS', () => {
  it('offers ten partner spheres', () => {
    expect(PARTNER_MARKS).toHaveLength(10)
  })

  it('gives every sphere a background, an ink and a label', () => {
    for (const mark of PARTNER_MARKS) {
      expect(mark.bg).toEqual(expect.any(String))
      expect(mark.fg).toEqual(expect.any(String))
      expect(mark.label.length).toBeGreaterThan(0)
    }
  })

  it('keeps the ink readable by never matching it to the background', () => {
    for (const mark of PARTNER_MARKS) expect(mark.fg).not.toBe(mark.bg)
  })

  it('labels each sphere with a different kind of partner', () => {
    const labels = PARTNER_MARKS.map((mark) => mark.label)
    expect(new Set(labels).size).toBe(labels.length)
  })
})
