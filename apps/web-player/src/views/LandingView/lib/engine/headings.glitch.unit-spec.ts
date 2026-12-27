import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountHeadingsHarness } from './headings.fixture'

const frames: FrameRequestCallback[] = []
const runFrames = () => {
  for (const fn of frames.splice(0)) fn(0)
}

let teardown = () => {}
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => {
    frames.push(fn)
    return frames.length
  })
})
afterEach(() => {
  teardown()
  frames.length = 0
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const mount = () => {
  const h = mountHeadingsHarness(
    '<div class="line" id="accent"><span>Go <em class="hl">far</em></span></div>' +
      '<div class="line" id="plain"><span>Stay</span></div>',
  )
  teardown = h.teardown
  const line = (id: string) => {
    const el = h.root.querySelector(`#${id}`)
    if (!(el instanceof HTMLElement)) throw new Error(`#${id} missing`)
    return el
  }
  return { ...h, accent: line('accent'), plain: line('plain') }
}

const glitching = (el: Element) => el.classList.contains('is-glitching')

describe('mountHeadings: glitch', () => {
  it('marks only lines with an accent word and remembers their text', () => {
    const { accent, plain } = mount()
    expect(accent.classList.contains('glitch')).toBe(true)
    expect(accent.dataset.text).toBe('Go far')
    expect(plain.classList.contains('glitch')).toBe(false)
    expect(plain.dataset.text).toBeUndefined()
  })

  it('restarts the glitch on the next frame and ends it after 700ms', () => {
    const { accent, api } = mount()
    accent.classList.add('is-glitching')
    api.glitch(accent)
    expect(glitching(accent)).toBe(false)
    runFrames()
    expect(glitching(accent)).toBe(true)
    vi.advanceTimersByTime(699)
    expect(glitching(accent)).toBe(true)
    vi.advanceTimersByTime(1)
    expect(glitching(accent)).toBe(false)
  })

  it('glitches an accent line when the pointer enters it', () => {
    const { accent, plain } = mount()
    accent.dispatchEvent(new Event('pointerenter'))
    plain.dispatchEvent(new Event('pointerenter'))
    runFrames()
    expect(glitching(accent)).toBe(true)
    expect(glitching(plain)).toBe(false)
  })

  it('stops reacting to the pointer after unmount', () => {
    const { accent, dispose } = mount()
    dispose()
    accent.dispatchEvent(new Event('pointerenter'))
    runFrames()
    expect(glitching(accent)).toBe(false)
  })

  it('cancels pending glitch endings on unmount', () => {
    const { accent, api, dispose } = mount()
    api.glitch(accent)
    runFrames()
    dispose()
    vi.advanceTimersByTime(1000)
    expect(glitching(accent)).toBe(true)
  })
})
