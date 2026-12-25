import { describe, expect, it } from 'vitest'
import { dashboardTiles } from './tiles'

/** The workspace grid is 12 columns wide. */
const GRID_COLUMNS = 12

describe('dashboardTiles', () => {
  it('offers every dashboard tile once, work first and data last', () => {
    expect(dashboardTiles.map((tile) => tile.id)).toEqual([
      'current',
      'attention',
      'numbers',
      'premiere',
      'releases',
      'coming-up',
      'activity',
      'listening',
    ])
  })

  it.each(dashboardTiles.map((tile) => [tile.id, tile] as const))(
    'gives %s a minimum size that fits inside its default size',
    (_id, tile) => {
      expect(tile.minSize.w).toBeGreaterThanOrEqual(1)
      expect(tile.minSize.h).toBeGreaterThanOrEqual(1)
      expect(tile.minSize.w).toBeLessThanOrEqual(tile.size.w)
      expect(tile.minSize.h).toBeLessThanOrEqual(tile.size.h)
      expect(tile.size.w).toBeLessThanOrEqual(GRID_COLUMNS)
    },
  )

  it('pairs the tiles into full, even rows of the grid', () => {
    for (let index = 0; index < dashboardTiles.length; index += 2) {
      const left = dashboardTiles[index]
      const right = dashboardTiles[index + 1]
      expect(left.size.w + right.size.w).toBe(GRID_COLUMNS)
      expect(left.size.h).toBe(right.size.h)
    }
  })
})
