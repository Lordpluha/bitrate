import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GridTile } from './grid'
import type { StoredTile, TileDefinition } from './layout'
import { layoutDefinitions, placedTile } from './layout.fixtures'
import { useCustomizableLayout } from './useCustomizableLayout'

interface SaveOptions {
  onSuccess?: () => void
}
type Mutate = (tiles: StoredTile[] | null, options?: SaveOptions) => void

const stored = {
  data: undefined as StoredTile[] | undefined,
  isPending: false,
}
const save = {
  mutate: vi.fn<Mutate>(),
  reset: vi.fn(),
  isPending: false,
  error: null as Error | null,
}

vi.mock('../api/useWorkspaceLayout', () => ({
  useWorkspaceLayout: () => stored,
  useSaveWorkspaceLayout: () => save,
}))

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

const render = (definitions: readonly TileDefinition[] = layoutDefinitions) =>
  renderHook(() => useCustomizableLayout('artist-1', 'dashboard', definitions))

const moved: GridTile[] = [
  { id: 'current', x: 0, y: 2, w: 8, h: 4 },
  { id: 'activity', x: 8, y: 0, w: 4, h: 4 },
  { id: 'listening', x: 0, y: 6, w: 6, h: 3 },
]

afterEach(() => {
  stored.data = undefined
  save.error = null
  save.mutate.mockReset()
  save.reset.mockReset()
})

describe('useCustomizableLayout', () => {
  it('shows the flowed default layout while the stored one loads', () => {
    const { result } = render(gappy)
    expect(result.current.tiles).toEqual([
      { id: 'wide', x: 0, y: 0, w: 8, h: 2 },
      { id: 'tall', x: 0, y: 2, w: 8, h: 4 },
      { id: 'small', x: 8, y: 2, w: 4, h: 2 },
    ])
  })

  it('reports the save error message', () => {
    save.error = new Error('layout.error.save')
    expect(render().result.current.saveError).toBe('layout.error.save')
  })

  it('clears the previous save result when customizing starts', () => {
    const { result } = render()
    act(() => result.current.edit())
    expect(save.reset).toHaveBeenCalledTimes(1)
    expect(result.current.editing).toBe(true)
  })

  it('drops the draft on cancel', () => {
    stored.data = [placedTile('current', { x: 0, y: 0, w: 8, h: 4 })]
    const { result } = render()
    const saved = result.current.tiles
    act(() => result.current.edit())
    act(() => result.current.change(moved))
    act(() => result.current.cancel())
    expect(result.current.editing).toBe(false)
    expect(result.current.tiles).toEqual(saved)
  })

  it('does nothing on Done outside customize mode', () => {
    const { result } = render()
    act(() => result.current.done())
    expect(save.mutate).not.toHaveBeenCalled()
    expect(result.current.editing).toBe(false)
  })

  it('leaves customize mode without saving an unchanged layout', () => {
    const { result } = render()
    act(() => result.current.edit())
    act(() => result.current.done())
    expect(save.mutate).not.toHaveBeenCalled()
    expect(result.current.editing).toBe(false)
  })

  it('stays in customize mode until the save succeeds', () => {
    let succeed: (() => void) | undefined
    save.mutate.mockImplementation((_tiles, options) => {
      succeed = options?.onSuccess
    })
    const { result } = render()
    act(() => result.current.edit())
    act(() => result.current.change(moved))
    act(() => result.current.done())
    expect(save.mutate).toHaveBeenCalledTimes(1)
    expect(result.current.editing).toBe(true)
    act(() => succeed?.())
    expect(succeed).toBeTypeOf('function')
    expect(result.current.editing).toBe(false)
  })
})
