import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  geometry,
  installSignalEnvironment,
  latestLayout,
  mountSignal,
  removeSignalEnvironment,
  type Section,
  signal,
} from './useLandingSignal.fixture'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

// Section anchors relative to the landing: (1050,60) (820,240) (300,650) (700,1500)
// (720,1940) (500,2700) (220,3060) and the cover centre (500,3550); spread 120.
const SPINE =
  'M1050.00,60.00 C973.33,120.00 896.38,180.00 820.00,240.00 C646.02,376.67 300.00,513.33 300.00,650.00 C300.00,933.33 676.51,1216.67 700.00,1500.00 C712.16,1646.67 720.00,1793.33 720.00,1940.00 C720.00,2193.33 606.89,2446.67 500.00,2700.00 C449.37,2820.00 220.00,2940.00 220.00,3060.00 C220.00,3223.33 406.67,3386.67 500.00,3550.00'
const FIRST_EDGE =
  'M1050.00,60.00 C948.60,88.56 795.32,117.12 745.81,145.69 C460.97,310.00 180.54,474.31 180.54,638.62 C180.54,938.13 563.34,1237.64 585.90,1537.15 C595.51,1664.86 601.63,1792.56 601.63,1920.27 C601.63,2163.88 490.50,2407.48 390.42,2651.08 C334.42,2787.39 100.00,2923.69 100.00,3060.00 C100.00,3223.33 366.67,3386.67 500.00,3550.00'
const LAST_EDGE =
  'M1050.00,60.00 C998.06,151.44 968.85,242.88 894.19,334.31 C805.18,443.34 419.46,552.36 419.46,661.38 C419.46,928.53 790.37,1195.69 814.10,1462.85 C828.82,1628.48 838.37,1794.10 838.37,1959.73 C838.37,2222.79 723.87,2485.85 609.58,2748.92 C564.53,2852.61 340.00,2956.31 340.00,3060.00 C340.00,3223.33 446.67,3386.67 500.00,3550.00'
const QUARTER_STRAND =
  'M1050.00,60.00 C960.97,104.28 849.52,148.56 782.90,192.84 C556.49,343.33 240.27,493.82 240.27,644.31 C240.27,935.73 619.82,1227.15 642.95,1518.58 C653.83,1655.76 660.82,1792.95 660.82,1930.14 C660.82,2178.60 548.63,2427.07 445.21,2675.54 C391.87,2803.69 160.00,2931.85 160.00,3060.00 C160.00,3223.33 386.67,3386.67 500.00,3550.00'
// The first edge traced from the cover back to the hero.
const FIRST_EDGE_BACK =
  'L500.00,3550.00 C366.67,3386.67 100.00,3223.33 100.00,3060.00 C100.00,2923.69 334.42,2787.39 390.42,2651.08 C490.50,2407.48 601.63,2163.88 601.63,1920.27 C601.63,1792.56 595.51,1664.86 585.90,1537.15 C563.34,1237.64 180.54,938.13 180.54,638.62 C180.54,474.31 460.97,310.00 745.81,145.69 C795.32,117.12 948.60,88.56 1050.00,60.00'

beforeEach(installSignalEnvironment)
afterEach(removeSignalEnvironment)

describe('useLandingSignal ribbon geometry', () => {
  it('sizes the canvas to the landing page', () => {
    mountSignal()
    expect(latestLayout()).toMatchObject({ width: 1000, height: 4000 })
  })

  it('runs the spine smoothly through every section anchor', () => {
    mountSignal()
    expect(latestLayout()?.spine).toBe(SPINE)
  })

  it('fans thirteen strands evenly from one edge to the other', () => {
    mountSignal()
    const strands = latestLayout()?.strands ?? []
    expect(strands.map(({ id }) => id)).toEqual(
      Array.from({ length: 13 }, (_, index) => `signal-strand-${index}`),
    )
    expect(strands[0].d).toBe(FIRST_EDGE)
    expect(strands[3].d).toBe(QUARTER_STRAND)
    expect(strands[6].d).toBe(SPINE)
    expect(strands[12].d).toBe(LAST_EDGE)
  })

  it('fills the surface between the two outer strands', () => {
    mountSignal()
    expect(latestLayout()?.surface).toBe(`${LAST_EDGE} ${FIRST_EDGE_BACK} Z`)
  })

  it('caps the strand spread at 150px on wide pages', () => {
    geometry.root.width = 2000
    mountSignal()
    const strands = latestLayout()?.strands ?? []
    // The hero anchor sits at (1640,240); its edges lie 150px either side of it.
    const anchor = (d: string) => d.split(' ')[3]
    expect(anchor(strands[6].d)).toBe('1640.00,240.00')
    expect(anchor(strands[0].d)).toBe('1585.09,100.41')
    expect(anchor(strands[12].d)).toBe('1694.91,379.59')
  })
})

describe('useLandingSignal measuring', () => {
  it.each([
    ['width', { width: 0, height: 4000 }],
    ['height', { width: 1000, height: 0 }],
  ])('draws nothing while the landing has no %s', (_, size) => {
    Object.assign(geometry.root, size)
    mountSignal()
    expect(latestLayout()).toBeNull()
  })

  it.each<Section>(['hero', 'journey', 'response', 'cover'])(
    'draws nothing when the %s section is missing',
    (missing) => {
      mountSignal({ missing })
      expect(latestLayout()).toBeNull()
      expect(signal.observers).toHaveLength(0)
    },
  )

  it('draws nothing outside the artist landing', () => {
    mountSignal({ insideLanding: false })
    expect(latestLayout()).toBeNull()
    expect(signal.observers).toHaveLength(0)
  })

  it('draws nothing without a container', () => {
    expect(() => mountSignal({ attachContainer: false })).not.toThrow()
    expect(latestLayout()).toBeNull()
  })

  it('draws nothing where ResizeObserver is unavailable', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    mountSignal()
    expect(latestLayout()).toBeNull()
  })

  it('observes the landing and each of its sections', () => {
    mountSignal()
    const [observer] = signal.observers
    expect(signal.observers).toHaveLength(1)
    const { root, hero, journey, response, cover } = signal.elements
    for (const element of [root, hero, journey, response, cover]) {
      expect(observer.observe).toHaveBeenCalledWith(element)
    }
  })

  it('remeasures on the next frame after a resize', () => {
    mountSignal()
    const [observer] = signal.observers
    geometry.root.height = 5000
    observer.callback()
    observer.callback()
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
    expect(latestLayout()?.height).toBe(4000)
    act(() => signal.frames.shift()?.(0))
    expect(latestLayout()?.height).toBe(5000)
    observer.callback()
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2)
  })

  it('keeps the same layout when nothing moved', () => {
    mountSignal()
    const before = latestLayout()
    const [observer] = signal.observers
    observer.callback()
    act(() => signal.frames.shift()?.(0))
    expect(latestLayout()).toBe(before)
  })

  it('stops observing and cancels a pending frame on unmount', () => {
    const view = mountSignal()
    const [observer] = signal.observers
    observer.callback()
    view.unmount()
    expect(observer.disconnect).toHaveBeenCalled()
    expect(cancelAnimationFrame).toHaveBeenCalledWith(1)
  })
})
