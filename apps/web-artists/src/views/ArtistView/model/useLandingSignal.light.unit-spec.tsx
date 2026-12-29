import { motionReduced } from '@shared/lib/motion'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  geometry,
  installSignalEnvironment,
  mountSignal,
  probe,
  removeSignalEnvironment,
  runFrames,
  SPINE_LENGTH,
  signal,
} from './useLandingSignal.fixture'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

// The light looks for 58% of a 1000px viewport below a container scrolled 200px up:
// 780px down the spine. Twelve halvings of 4096 settle on the 779–780 interval.
const RESTING = {
  position: String(779.5 / SPINE_LENGTH),
  transform: 'translate(1559.00 779.50)',
}

beforeEach(() => {
  installSignalEnvironment()
  vi.mocked(motionReduced).mockReturnValue(false)
})
afterEach(removeSignalEnvironment)

describe('useLandingSignal light', () => {
  it('places the light beside the viewport as soon as the ribbon is drawn', () => {
    mountSignal()
    expect(probe()).toEqual(RESTING)
  })

  it('stays dark when motion is reduced', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    mountSignal()
    expect(probe()).toEqual({ position: '', transform: null })
  })

  it.each([
    ['container', { attachContainer: false }],
    ['spine', { attachSpine: false }],
    ['head', { attachHead: false }],
  ])('stays dark without its %s', (_, options) => {
    mountSignal(options)
    expect(probe().position).toBe('')
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('follows the page on the next frame after a scroll', () => {
    mountSignal()
    geometry.container.top = -1000
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
    expect(probe()).toEqual(RESTING)
    runFrames()
    expect(probe()).toEqual({
      position: String(1579.5 / SPINE_LENGTH),
      transform: 'translate(3159.00 1579.50)',
    })
    window.dispatchEvent(new Event('scroll'))
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2)
  })

  it('follows the page after a resize', () => {
    mountSignal()
    vi.stubGlobal('innerHeight', 2000)
    window.dispatchEvent(new Event('resize'))
    runFrames()
    // 1160 + 200 = 1360px down the spine.
    expect(probe().transform).toBe('translate(2719.00 1359.50)')
  })

  it('listens to scroll and resize passively', () => {
    const listen = vi.spyOn(window, 'addEventListener')
    mountSignal()
    expect(listen).toHaveBeenCalledWith('scroll', expect.any(Function), {
      passive: true,
    })
    expect(listen).toHaveBeenCalledWith('resize', expect.any(Function), {
      passive: true,
    })
  })

  it('goes dark when the OS starts asking for less motion', () => {
    mountSignal()
    geometry.container.top = -1000
    vi.mocked(motionReduced).mockReturnValue(true)
    signal.preference.dispatchEvent(new Event('change'))
    runFrames()
    expect(probe()).toEqual(RESTING)
    vi.mocked(motionReduced).mockReturnValue(false)
    signal.preference.dispatchEvent(new Event('change'))
    runFrames()
    expect(probe().transform).toBe('translate(3159.00 1579.50)')
  })

  it('reacts to the workspace Motion setting', async () => {
    mountSignal()
    geometry.container.top = -1000
    document.documentElement.setAttribute('data-motion', 'full')
    await act(async () => {})
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
    runFrames()
    expect(probe().transform).toBe('translate(3159.00 1579.50)')
    document.documentElement.removeAttribute('data-motion')
  })

  it('ignores unrelated attribute changes on the document', async () => {
    mountSignal()
    document.documentElement.setAttribute('data-unrelated', 'yes')
    await act(async () => {})
    expect(requestAnimationFrame).not.toHaveBeenCalled()
    document.documentElement.removeAttribute('data-unrelated')
  })

  it('cancels a pending light frame on unmount', () => {
    const view = mountSignal()
    window.dispatchEvent(new Event('scroll'))
    view.unmount()
    expect(cancelAnimationFrame).toHaveBeenCalledWith(1)
  })

  it('stops following the page after unmount', async () => {
    const view = mountSignal()
    view.unmount()
    // No frame is pending, so any listener left behind would request one.
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('resize'))
    signal.preference.dispatchEvent(new Event('change'))
    document.documentElement.setAttribute('data-motion', 'reduced')
    await act(async () => {})
    document.documentElement.removeAttribute('data-motion')
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })
})
