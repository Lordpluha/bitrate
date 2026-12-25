import { afterEach, describe, expect, it, vi } from 'vitest'
import { motionReduced } from './motion'

function osPrefersReducedMotion(matches: boolean) {
  const matchMedia = vi.fn((query: string) => ({
    matches: matches && query === '(prefers-reduced-motion: reduce)',
  }))
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: matchMedia,
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(window, 'matchMedia')
  delete document.documentElement.dataset.motion
})

describe('motionReduced', () => {
  it('reports full motion when neither the OS nor the workspace asks for less', () => {
    osPrefersReducedMotion(false)
    document.documentElement.dataset.motion = 'full'
    expect(motionReduced()).toBe(false)
  })

  it('follows the workspace Motion setting', () => {
    osPrefersReducedMotion(false)
    document.documentElement.dataset.motion = 'reduced'
    expect(motionReduced()).toBe(true)
  })

  it('follows the OS reduced-motion preference', () => {
    osPrefersReducedMotion(true)
    expect(motionReduced()).toBe(true)
  })

  it('treats a render without a window as reduced', () => {
    vi.stubGlobal('window', undefined)
    expect(motionReduced()).toBe(true)
  })
})
