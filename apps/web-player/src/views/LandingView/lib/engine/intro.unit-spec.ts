import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { playIntro } from './intro'
import {
  addLogo,
  findCall,
  gsapLog,
  installSvgGeometry,
  introContext,
  observers,
} from './intro.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./intro.fixture')
  return { gsap: fakeGsap }
})

const SEEN_KEY = 'bitrate-landing-intro'
let undo: () => void

beforeEach(() => {
  undo = installSvgGeometry()
  addLogo()
})

afterEach(() => {
  vi.restoreAllMocks()
  undo()
})

/** Lets already-resolved promise callbacks run. */
const flush = async () => {
  for (let i = 0; i < 3; i += 1) await Promise.resolve()
}

const fadeOut = () => findCall({ method: 'to', key: 'onStart' })

describe('playIntro: skipped', () => {
  it('resolves at once when the root has no intro', async () => {
    const { ctx } = introContext({ intro: false })
    await expect(playIntro(ctx)).resolves.toBeUndefined()
    expect(gsapLog.calls).toEqual([])
    expect(sessionStorage.getItem(SEEN_KEY)).toBeNull()
  })

  it.each([
    ['without a canvas', { canvas: false }],
    ['with reduced motion', { reduce: true }],
  ])('hides the intro %s', async (_, options) => {
    const { ctx, overlay } = introContext(options)
    await playIntro(ctx)
    expect(overlay.hidden).toBe(true)
    expect(ctx.state.intro).toBe(false)
    expect(gsapLog.calls).toEqual([])
  })

  it('hides the intro once it was seen this session', async () => {
    sessionStorage.setItem(SEEN_KEY, '1')
    const { ctx, overlay, el } = introContext()
    await playIntro(ctx)
    expect(overlay.hidden).toBe(true)
    expect(el.querySelector('svg')).toBeNull()
  })
})

describe('playIntro: plays', () => {
  it('plays when the session flag holds another value', () => {
    sessionStorage.setItem(SEEN_KEY, '0')
    const { ctx, overlay } = introContext()
    void playIntro(ctx)
    expect(overlay.hidden).toBe(false)
    expect(ctx.state.intro).toBe(true)
  })

  it('plays when session storage cannot be read or written', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { ctx, el } = introContext()
    void playIntro(ctx)
    expect(ctx.state.intro).toBe(true)
    expect(el.querySelector('svg')).not.toBeNull()
  })

  it('marks the session seen and draws the logo into the canvas', () => {
    const { ctx, el } = introContext()
    void playIntro(ctx)
    expect(sessionStorage.getItem(SEEN_KEY)).toBe('1')
    expect(ctx.state.intro).toBe(true)
    expect(el.children).toHaveLength(1)
    expect(el.firstElementChild?.tagName).toBe('svg')
  })

  it('fades in the wordmark after the ribbon starts', () => {
    const { ctx, overlay } = introContext()
    void playIntro(ctx)
    const from = findCall({ method: 'from' })
    expect([...(from.target as NodeListOf<Element>)]).toEqual([
      ...overlay.querySelectorAll('b, .mono'),
    ])
    expect(from.vars).toEqual({
      opacity: 0,
      y: 10,
      duration: 0.5,
      delay: 1.2,
      stagger: 0.1,
    })
  })

  it('stays pending until the fade-out starts, then resolves', async () => {
    const { ctx, overlay } = introContext()
    let done = false
    const played = playIntro(ctx).then(() => {
      done = true
    })
    await flush()
    expect(done).toBe(false)
    const call = fadeOut()
    expect(call.target).toBe(overlay)
    expect(call.vars).toMatchObject({
      opacity: 0,
      duration: 0.6,
      delay: 3.5,
      ease: 'power2.inOut',
    })
    ;(call.vars.onStart as () => void)()
    await played
    expect(done).toBe(true)
    expect(overlay.hidden).toBe(false)
  })

  it('tears the drawing down and hides the intro when the fade completes', () => {
    const { ctx, overlay, el } = introContext()
    void playIntro(ctx)
    ;(fadeOut().vars.onComplete as () => void)()
    expect(overlay.hidden).toBe(true)
    expect(ctx.state.intro).toBe(false)
    expect(gsapLog.kills).toBe(1)
    expect(observers[0]?.disconnected).toBe(true)
    expect(observers[0]?.observed).toEqual([el])
  })

  it('registers the teardown with the engine', () => {
    const { ctx, disposers } = introContext()
    void playIntro(ctx)
    expect(disposers).toHaveLength(1)
    disposers[0]?.()
    expect(gsapLog.kills).toBe(1)
    expect(observers[0]?.disconnected).toBe(true)
  })
})

describe('playIntro: without a logo symbol', () => {
  it('leaves the canvas untouched when #bitrate-logo is not a geometry element', () => {
    document.getElementById('bitrate-logo')?.remove()
    addLogo({ geometry: false })
    const { ctx, el, disposers } = introContext()
    void playIntro(ctx)
    expect(el.innerHTML).toBe('<i>placeholder</i>')
    expect(observers).toEqual([])
    expect(() => disposers[0]?.()).not.toThrow()
    expect(gsapLog.kills).toBe(0)
  })
})
