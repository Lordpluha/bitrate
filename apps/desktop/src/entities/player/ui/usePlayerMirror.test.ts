import type { BitratePlayerElement } from '@bitrate/player/contract'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerPlayerElement } from '../model/playerElement'
import { usePlayerMirror } from './usePlayerMirror'

type Define = () => Promise<void>

const player = vi.hoisted(() => ({ defineBitratePlayer: vi.fn<Define>() }))

vi.mock('@bitrate/player', () => player)

type MirrorRef = ReturnType<typeof usePlayerMirror>
type Latest = { current?: MirrorRef }

const latest: Latest = {}

const Probe = () => {
  latest.current = usePlayerMirror()
  return null
}

const makeElement = (): BitratePlayerElement => document.createElement('bitrate-player')

let root: Root | undefined

const mount = () => {
  root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe)))
}

/** Calls the ref the way React would, then lets the definition promise settle. */
const attach = async (node: BitratePlayerElement | null) => {
  await act(async () => {
    latest.current?.(node)
  })
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  player.defineBitratePlayer.mockResolvedValue(undefined)
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  latest.current = undefined
  registerPlayerElement(null)
  player.defineBitratePlayer.mockReset()
})

describe('usePlayerMirror', () => {
  it('mounts without a node', () => {
    expect(mount).not.toThrow()
  })

  it('mirrors the playing element once the player is defined', async () => {
    const playing = makeElement()
    registerPlayerElement(playing)
    mount()
    const node = makeElement()
    await attach(node)
    expect(player.defineBitratePlayer).toHaveBeenCalledOnce()
    expect(node.mirror).toBe(playing)
  })

  it('follows the playing element when it changes', async () => {
    mount()
    const node = makeElement()
    await attach(node)
    expect(node.mirror).toBeNull()
    const playing = makeElement()
    act(() => registerPlayerElement(playing))
    expect(node.mirror).toBe(playing)
  })

  it('does not mirror before the player is defined', async () => {
    player.defineBitratePlayer.mockReturnValue(new Promise<void>(() => undefined))
    const playing = makeElement()
    registerPlayerElement(playing)
    mount()
    const node = makeElement()
    await attach(node)
    expect(node.mirror).toBeUndefined()
  })

  it('stops mirroring at once when the node detaches', async () => {
    const playing = makeElement()
    registerPlayerElement(playing)
    mount()
    const node = makeElement()
    await attach(node)
    player.defineBitratePlayer.mockReturnValue(new Promise<void>(() => undefined))
    await attach(null)
    act(() => registerPlayerElement(makeElement()))
    expect(node.mirror).toBe(playing)
  })
})
