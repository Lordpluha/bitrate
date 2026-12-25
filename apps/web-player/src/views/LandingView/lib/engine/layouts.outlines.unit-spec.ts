import { describe, expect, it } from 'vitest'
import type { SceneId } from '../../model/scenes'
import {
  at,
  type Edge,
  edgeCounts,
  edgeOf,
  type Frame,
  indices,
  spread,
} from './layouts.fixture'

/** Every particle of `ids` lies on `frame` and each of its four sides gets a fair share. */
const expectOutline = ({
  scene,
  ids,
  frame,
}: {
  scene: SceneId
  ids: readonly number[]
  frame: Frame
}) => {
  const counts = edgeCounts({ scene, ids, frame })
  expect(counts.get(null) ?? 0).toBe(0)
  const perimeter = 2 * (frame.w + frame.h)
  const share: Record<Edge, number> = {
    top: frame.w / perimeter,
    right: frame.h / perimeter,
    bottom: frame.w / perimeter,
    left: frame.h / perimeter,
  }
  const edges: readonly Edge[] = ['top', 'right', 'bottom', 'left']
  for (const edge of edges) {
    const got = (counts.get(edge) ?? 0) / ids.length
    const expected = share[edge]
    expect(Math.abs(got - expected)).toBeLessThan(0.08)
  }
}

const SIDEBAR = { x: 48, y: 230, w: 360, h: 600 }
const BROWSE = { x: 424, y: 230, w: 600, h: 600 }
const ARTISTS = { x: 1040, y: 230, w: 352, h: 600 }

describe('library layout', () => {
  it('outlines the sidebar, the browse grid and the artists column in index order', () => {
    expectOutline({
      scene: 'library',
      ids: indices({ to: 720 }),
      frame: SIDEBAR,
    })
    expectOutline({
      scene: 'library',
      ids: indices({ from: 720, to: 1680 }),
      frame: BROWSE,
    })
    expectOutline({
      scene: 'library',
      ids: indices({ from: 1680 }),
      frame: ARTISTS,
    })
  })

  it('switches frames exactly at 30% and 70% of the field', () => {
    expect(
      edgeOf({ p: at({ scene: 'library', i: 719 }), frame: SIDEBAR }),
    ).not.toBeNull()
    expect(
      edgeOf({ p: at({ scene: 'library', i: 720 }), frame: BROWSE }),
    ).not.toBeNull()
    expect(
      edgeOf({ p: at({ scene: 'library', i: 1679 }), frame: BROWSE }),
    ).not.toBeNull()
    expect(
      edgeOf({ p: at({ scene: 'library', i: 1680 }), frame: ARTISTS }),
    ).not.toBeNull()
  })

  it('jitters depth within ±15 on both sides of the board', () => {
    const { min, max } = spread(
      indices().map((i) => at({ scene: 'library', i })[2]),
    )
    expect(min).toBeGreaterThanOrEqual(-15)
    expect(max).toBeLessThanOrEqual(15)
    expect(min).toBeLessThan(-14)
    expect(max).toBeGreaterThan(14)
  })
})

const WINDOW = { x: 676, y: 116, w: 732, h: 716 }
const PHONE = { x: 352, y: 196, w: 300, h: 600 }

/** The arc from the phone to the window at progress t (0…1). */
const arcX = (t: number) => 502 + 200 * t + Math.sin(t * 3.1) * 30

describe('devices layout', () => {
  it('outlines the desktop window flat on the board', () => {
    const ids = indices({ to: 1080 })
    expectOutline({ scene: 'devices', ids, frame: WINDOW })
    for (const i of ids) expect(at({ scene: 'devices', i })[2]).toBe(0)
  })

  it('outlines the phone slightly in front', () => {
    const ids = indices({ from: 1080, to: 1800 })
    expectOutline({ scene: 'devices', ids, frame: PHONE })
    for (const i of ids) expect(at({ scene: 'devices', i })[2]).toBe(20)
  })

  it('joins them with an arc rising from the phone towards the window', () => {
    const ids = indices({ from: 1800 })
    const rise: number[] = []
    for (const i of ids) {
      const [x, y, z] = at({ scene: 'devices', i })
      expect(z).toBe(10)
      expect(790 - y).toBeGreaterThan(-0.01)
      const t = Math.sqrt(Math.max(0, 790 - y) / 150)
      expect(t).toBeLessThanOrEqual(1.001)
      expect(x).toBeCloseTo(arcX(t), 0)
      rise.push(790 - y)
    }
    const { min, max } = spread(rise)
    expect(min).toBeLessThan(5)
    expect(max).toBeGreaterThan(140)
  })

  it('switches parts exactly at 45% and 75% of the field', () => {
    expect(
      edgeOf({ p: at({ scene: 'devices', i: 1079 }), frame: WINDOW }),
    ).not.toBeNull()
    expect(at({ scene: 'devices', i: 1080 })[2]).toBe(20)
    expect(at({ scene: 'devices', i: 1799 })[2]).toBe(20)
    expect(at({ scene: 'devices', i: 1800 })[2]).toBe(10)
  })
})
