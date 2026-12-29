import { expect, vi } from 'vitest'

/** The zone's layout size; its on-screen box is half as large (the board is scaled by 0.5). */
const ZONE = { width: 1000, height: 800 } as const
const BOX = { left: 10, top: 20, width: 500, height: 400 } as const

/** The `#partnerZone` inside the landing root, with a fixed layout and pointer capture. */
export const partnerZone = ({ root }: { root: HTMLElement }) => {
  const zone = document.createElement('div')
  zone.id = 'partnerZone'
  Object.defineProperty(zone, 'offsetWidth', { value: ZONE.width })
  Object.defineProperty(zone, 'offsetHeight', { value: ZONE.height })
  vi.spyOn(zone, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(BOX.left, BOX.top, BOX.width, BOX.height),
  )
  const capture = vi.fn<(pointerId: number) => void>()
  Object.defineProperty(zone, 'setPointerCapture', { value: capture })
  root.append(zone)
  return { zone, capture }
}

/** Fires a pointer event at a point given in zone layout units. */
export const pointerAt = ({
  zone,
  type,
  x = 0,
  y = 0,
  pointerId = 7,
}: {
  zone: HTMLElement
  type: string
  x?: number
  y?: number
  pointerId?: number
}) => {
  const e = new PointerEvent(type, {
    clientX: BOX.left + (x * BOX.width) / ZONE.width,
    clientY: BOX.top + (y * BOX.height) / ZONE.height,
  })
  Object.defineProperty(e, 'pointerId', { value: pointerId })
  zone.dispatchEvent(e)
}

/** Where a bubble was drawn: its top-left corner and squash, read from its transform. */
export type Placement = { x: number; y: number; sx: number; sy: number }

export const placement = (el: Element | undefined): Placement | null => {
  const transform = el instanceof HTMLElement ? el.style.transform : ''
  const m = transform.match(/^translate\((.+)px, (.+)px\) scale\((.+), (.+)\)$/)
  if (!m) return null
  return {
    x: Number(m[1]),
    y: Number(m[2]),
    sx: Number(m[3]),
    sy: Number(m[4]),
  }
}

/** Placements of the bubbles at the given indexes. */
export const placements = ({
  zone,
  indexes,
}: {
  zone: HTMLElement
  indexes: readonly number[]
}) => indexes.map((i) => placement(zone.children[i]))

/** Asserts a placement to three decimals. */
export const expectPlacement = ({
  actual,
  expected,
}: {
  actual: Placement | null
  expected: readonly number[]
}) => {
  const [x, y, sx, sy] = expected
  if (!actual) throw new Error('the bubble was never drawn')
  expect(actual.x).toBeCloseTo(x ?? Number.NaN, 3)
  expect(actual.y).toBeCloseTo(y ?? Number.NaN, 3)
  if (sx !== undefined) expect(actual.sx).toBeCloseTo(sx, 4)
  if (sy !== undefined) expect(actual.sy).toBeCloseTo(sy, 4)
}
