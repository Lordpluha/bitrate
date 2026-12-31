import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBitratePlayerDefined } from './bitratePlayer'

// The player bundle is not needed: only its tag name matters to the hook.
vi.mock('@bitrate/player', () => ({
  BITRATE_PLAYER_TAG_NAME: 'bitrate-player',
}))

type Upgrade = () => void

/** Holds `whenDefined` open until the test upgrades the element. */
function controlUpgrade(): { upgrade: Upgrade } {
  let resolve: Upgrade = () => undefined
  const pending = new Promise<CustomElementConstructor>((done) => {
    resolve = () => done(HTMLElement)
  })
  vi.spyOn(customElements, 'whenDefined').mockReturnValue(pending)
  return { upgrade: resolve }
}

describe('useBitratePlayerDefined', () => {
  let upgrade: Upgrade

  beforeEach(() => {
    upgrade = controlUpgrade().upgrade
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('is false while <bitrate-player> has not upgraded', () => {
    const { result } = renderHook(() => useBitratePlayerDefined())

    expect(result.current).toBe(false)
    expect(customElements.whenDefined).toHaveBeenCalledWith('bitrate-player')
  })

  it('turns true once <bitrate-player> is defined', async () => {
    const { result } = renderHook(() => useBitratePlayerDefined())

    await act(async () => {
      upgrade()
    })

    expect(result.current).toBe(true)
  })

  it('stays true across rerenders after the upgrade', async () => {
    const { result, rerender } = renderHook(() => useBitratePlayerDefined())
    await act(async () => {
      upgrade()
    })

    rerender()

    expect(result.current).toBe(true)
    expect(customElements.whenDefined).toHaveBeenCalledTimes(1)
  })
})
