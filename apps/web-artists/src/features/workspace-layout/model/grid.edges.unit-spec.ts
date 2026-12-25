import { describe, expect, it } from 'vitest'
import {
  type GridTile,
  placeTile,
  type ResizeHandle,
  resizeTile,
  resizeTileFrom,
} from './grid'

const min = { w: 2, h: 2 }

const byId = (tiles: readonly GridTile[], id: string) =>
  tiles.find((tile) => tile.id === id)

describe('grid operations on a missing tile', () => {
  const tiles: GridTile[] = [{ id: 'a', x: 0, y: 0, w: 4, h: 2 }]

  it('placeTile leaves the layout as it was', () => {
    expect(placeTile(tiles, 'ghost', { x: 2, y: 2, w: 4, h: 2 }, min)).toEqual({
      tiles,
      shrunk: false,
    })
  })

  it('resizeTile leaves the layout as it was', () => {
    expect(resizeTile(tiles, 'ghost', { w: 6, h: 3 }, min)).toEqual(tiles)
  })

  it('resizeTileFrom leaves the layout as it was', () => {
    expect(resizeTileFrom(tiles, 'ghost', 'se', { x: 2, y: 2 }, min)).toEqual(
      tiles,
    )
  })
})

describe('placeTile picking the free rectangle', () => {
  it('ignores the cells the moved tile itself occupied', () => {
    const tiles: GridTile[] = [
      { id: 'a', x: 0, y: 0, w: 4, h: 2 },
      { id: 'b', x: 1, y: 3, w: 4, h: 2 },
    ]
    const result = placeTile(tiles, 'a', { x: 1, y: 1, w: 4, h: 3 }, min)
    expect(result.shrunk).toBe(true)
    expect(byId(result.tiles, 'a')).toEqual({ id: 'a', x: 1, y: 1, w: 4, h: 2 })
    expect(byId(result.tiles, 'b')).toEqual(tiles[1])
  })

  it('shrinks down to exactly the minimum width and reports it', () => {
    const tiles: GridTile[] = [
      { id: 'a', x: 0, y: 5, w: 4, h: 2 },
      { id: 'b', x: 2, y: 0, w: 4, h: 2 },
    ]
    const result = placeTile(tiles, 'a', { x: 0, y: 0, w: 4, h: 2 }, min)
    expect(result.shrunk).toBe(true)
    expect(byId(result.tiles, 'a')).toEqual({ id: 'a', x: 0, y: 0, w: 2, h: 2 })
    expect(byId(result.tiles, 'b')).toEqual(tiles[1])
  })

  it('prefers a narrower, taller rectangle when its area is larger', () => {
    const tiles: GridTile[] = [
      { id: 'a', x: 0, y: 8, w: 4, h: 2 },
      { id: 'dot', x: 3, y: 2, w: 1, h: 1 },
    ]
    const result = placeTile(tiles, 'a', { x: 0, y: 0, w: 4, h: 4 }, min)
    expect(byId(result.tiles, 'a')).toEqual({ id: 'a', x: 0, y: 0, w: 3, h: 4 })
  })

  it('keeps the first, widest rectangle when areas tie', () => {
    const tiles: GridTile[] = [
      { id: 'a', x: 0, y: 8, w: 4, h: 2 },
      { id: 'dot', x: 2, y: 2, w: 1, h: 1 },
    ]
    const result = placeTile(tiles, 'a', { x: 0, y: 0, w: 4, h: 4 }, min)
    expect(byId(result.tiles, 'a')).toEqual({ id: 'a', x: 0, y: 0, w: 4, h: 2 })
  })
})

function drag(
  tiles: readonly GridTile[],
  handle: ResizeHandle,
  delta: { x: number; y: number },
) {
  return resizeTileFrom(tiles, 'tile', handle, delta, min)
}

describe('resizeTileFrom west edge stops', () => {
  it('stops at a tile that ends exactly at the left edge', () => {
    const tiles: GridTile[] = [
      { id: 'left', x: 0, y: 2, w: 3, h: 2 },
      { id: 'tile', x: 3, y: 2, w: 3, h: 2 },
    ]
    expect(byId(drag(tiles, 'w', { x: -2, y: 0 }), 'tile')).toEqual(tiles[1])
  })

  it('ignores tiles above, below or to the right of the tile', () => {
    const tiles: GridTile[] = [
      { id: 'above', x: 0, y: 0, w: 3, h: 2 },
      { id: 'below', x: 0, y: 4, w: 3, h: 2 },
      { id: 'right', x: 6, y: 2, w: 6, h: 2 },
      { id: 'tile', x: 3, y: 2, w: 3, h: 2 },
    ]
    const next = drag(tiles, 'w', { x: -3, y: 0 })
    expect(byId(next, 'tile')).toEqual({ id: 'tile', x: 0, y: 2, w: 6, h: 2 })
    expect(next.filter((tile) => tile.id !== 'tile')).toEqual(tiles.slice(0, 3))
  })
})

describe('resizeTileFrom north edge stops', () => {
  it('stops at a tile that ends exactly at the top edge', () => {
    const tiles: GridTile[] = [
      { id: 'up', x: 3, y: 0, w: 3, h: 2 },
      { id: 'tile', x: 3, y: 2, w: 3, h: 2 },
    ]
    const next = drag(tiles, 'n', { x: 0, y: -2 })
    expect(next).toEqual(tiles)
  })

  it('ignores tiles beside the columns or below the tile', () => {
    const tiles: GridTile[] = [
      { id: 'upLeft', x: 0, y: 0, w: 3, h: 2 },
      { id: 'upRight', x: 6, y: 0, w: 3, h: 2 },
      { id: 'down', x: 3, y: 4, w: 3, h: 2 },
      { id: 'tile', x: 3, y: 2, w: 3, h: 2 },
    ]
    const next = drag(tiles, 'n', { x: 0, y: -2 })
    expect(byId(next, 'tile')).toEqual({ id: 'tile', x: 3, y: 0, w: 3, h: 4 })
    expect(next.filter((tile) => tile.id !== 'tile')).toEqual(tiles.slice(0, 3))
  })
})
