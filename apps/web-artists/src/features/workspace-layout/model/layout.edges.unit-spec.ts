import { describe, expect, it } from 'vitest'
import {
  fromStoredLayout,
  type StoredTile,
  sameStoredLayout,
  type TileDefinition,
  toStoredLayout,
} from './layout'
import { layoutDefinitions as definitions, placedTile } from './layout.fixtures'

/** Tiles whose flowed default differs from filling the first free spots one by one. */
const gappy: TileDefinition[] = [
  {
    id: 'wide',
    label: 'dashboard.current',
    size: { w: 8, h: 2 },
    minSize: { w: 2, h: 2 },
  },
  {
    id: 'tall',
    label: 'dashboard.activity.title',
    size: { w: 8, h: 4 },
    minSize: { w: 2, h: 2 },
  },
  {
    id: 'small',
    label: 'dashboard.listening.title',
    size: { w: 4, h: 2 },
    minSize: { w: 2, h: 2 },
  },
]

describe('fromStoredLayout without a stored layout', () => {
  it('flows the default layout in band order', () => {
    expect(fromStoredLayout(gappy, [])).toEqual([
      { id: 'wide', x: 0, y: 0, w: 8, h: 2 },
      { id: 'tall', x: 0, y: 2, w: 8, h: 4 },
      { id: 'small', x: 8, y: 2, w: 4, h: 2 },
    ])
  })
})

describe('fromStoredLayout with partial coordinates', () => {
  const current = definitions.slice(0, 1)
  const base: StoredTile = {
    id: 'current',
    size: 'M',
    columns: 8,
    rows: 4,
    hidden: false,
  }

  it('flows a tile stored with only a row', () => {
    expect(fromStoredLayout(current, [{ ...base, y: 5 }])).toEqual([
      { id: 'current', x: 0, y: 0, w: 8, h: 4 },
    ])
  })

  it('flows a tile stored with only a column', () => {
    expect(fromStoredLayout(current, [{ ...base, x: 4 }])).toEqual([
      { id: 'current', x: 0, y: 0, w: 8, h: 4 },
    ])
  })

  it('flows the whole layout when only some tiles have coordinates', () => {
    const tiles = fromStoredLayout(definitions.slice(0, 2), [
      { ...base, x: 4, y: 5 },
      { id: 'activity', size: 'S', hidden: false },
    ])
    expect(tiles).toEqual([
      { id: 'current', x: 0, y: 0, w: 8, h: 4 },
      { id: 'activity', x: 8, y: 0, w: 4, h: 4 },
    ])
  })
})

describe('toStoredLayout legacy presets', () => {
  it('names eight columns M and wider tiles L', () => {
    const stored = toStoredLayout(definitions, [
      { id: 'current', x: 0, y: 0, w: 8, h: 4 },
      { id: 'listening', x: 0, y: 4, w: 9, h: 3 },
    ])
    expect(stored.map((tile) => [tile.id, tile.size])).toEqual([
      ['current', 'M'],
      ['listening', 'L'],
      ['activity', 'S'],
    ])
  })
})

describe('sameStoredLayout with different lengths', () => {
  const stored: StoredTile[] = [
    placedTile('current', { x: 0, y: 0, w: 8, h: 4 }),
    placedTile('activity', { x: 8, y: 0, w: 4, h: 4 }, 'S'),
  ]

  it('rejects a response with extra tiles', () => {
    expect(sameStoredLayout(stored.slice(0, 1), stored)).toBe(false)
  })

  it('rejects a response with missing tiles', () => {
    expect(sameStoredLayout(stored, stored.slice(0, 1))).toBe(false)
  })
})
