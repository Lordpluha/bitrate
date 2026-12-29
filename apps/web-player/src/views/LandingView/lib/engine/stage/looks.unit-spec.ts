import { describe, expect, it } from 'vitest'
import { LANDING_SCENES } from '../../../model/scenes'
import { LOOK, MOBILE_LOOK } from './looks'

const SCENE_IDS = LANDING_SCENES.map((scene) => scene.id)
const PALETTE = /^(purple|magenta|blue|green)-\d{3}$/

describe('LOOK', () => {
  it.each(SCENE_IDS)(
    'gives scene %s a complete placement on the board',
    (id) => {
      const look = LOOK[id]
      expect(Number.isInteger(look.shape)).toBe(true)
      expect(look.shape).toBeGreaterThanOrEqual(0)
      expect(look.size).toBeGreaterThan(0)
      for (const value of [look.x, look.y, look.rx, look.amp, look.twist]) {
        expect(Number.isFinite(value)).toBe(true)
      }
      expect(look.amp).toBeGreaterThan(0)
    },
  )

  it.each(SCENE_IDS)(
    'paints scene %s with three distinct palette tokens',
    (id) => {
      const colours = LOOK[id].c
      expect(colours).toHaveLength(3)
      expect(new Set(colours).size).toBe(3)
      for (const name of colours) expect(name).toMatch(PALETTE)
    },
  )

  it('shows the partner logos only in the partners scene', () => {
    const withPartners = SCENE_IDS.filter((id) => LOOK[id].partners === true)
    expect(withPartners).toEqual(['partners'])
  })

  it('shows the cradle only in the closing call to action', () => {
    const withCradle = SCENE_IDS.filter((id) => LOOK[id].cradle === true)
    expect(withCradle).toEqual(['cta'])
  })
})

describe('MOBILE_LOOK', () => {
  it('places the signal inside the viewport as shares of its width and height', () => {
    for (const share of [MOBILE_LOOK.x, MOBILE_LOOK.y, MOBILE_LOOK.size]) {
      expect(share).toBeGreaterThan(0)
      expect(share).toBeLessThan(1)
    }
  })

  it('keeps the signal in the top-right corner', () => {
    expect(MOBILE_LOOK.x).toBeGreaterThan(0.5)
    expect(MOBILE_LOOK.y).toBeLessThan(0.5)
  })
})
