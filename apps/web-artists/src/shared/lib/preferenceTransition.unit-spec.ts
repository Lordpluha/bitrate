import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { motionReduced } from './motion'
import { transitionPreference } from './preferenceTransition'

vi.mock('./motion', () => ({ motionReduced: vi.fn(() => false) }))

/** A view transition whose snapshot callback and finish the spec drives by hand. */
interface FakeTransition {
  runUpdate: () => void
  finish: () => void
  skipTransition: ReturnType<typeof vi.fn>
}

let transitions: FakeTransition[]
const root = document.documentElement

function fakeStartViewTransition(callback: () => void) {
  let finish: () => void = () => undefined
  const finished = new Promise<void>((resolve) => {
    finish = resolve
  })
  const transition: FakeTransition = {
    runUpdate: callback,
    finish,
    skipTransition: vi.fn(),
  }
  transitions.push(transition)
  return {
    ready: Promise.resolve(),
    finished,
    updateCallbackDone: Promise.resolve(),
    skipTransition: transition.skipTransition,
  }
}

/** Lets the `finished.catch().then()` chain settle. */
async function settle() {
  for (let tick = 0; tick < 5; tick += 1) await Promise.resolve()
}

beforeEach(() => {
  transitions = []
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    writable: true,
    value: vi.fn(fakeStartViewTransition),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.mocked(motionReduced).mockReturnValue(false)
  Reflect.deleteProperty(document, 'startViewTransition')
  delete root.dataset.preferenceTransition
})

describe('transitionPreference', () => {
  it('applies the change inside a view transition marked with its kind', () => {
    const update = vi.fn()
    transitionPreference('theme', update)
    expect(root.dataset.preferenceTransition).toBe('theme')
    expect(update).not.toHaveBeenCalled()
    transitions[0]?.runUpdate()
    expect(update).toHaveBeenCalledOnce()
  })

  it('clears the marker once the transition finishes', async () => {
    transitionPreference('language', vi.fn())
    expect(root.dataset.preferenceTransition).toBe('language')
    transitions[0]?.finish()
    await settle()
    expect(root.dataset.preferenceTransition).toBeUndefined()
  })

  it('lets a newer choice win over a skipped older transition', async () => {
    const older = vi.fn()
    const newer = vi.fn()
    transitionPreference('theme', older)
    transitionPreference('language', newer)
    expect(transitions[0]?.skipTransition).toHaveBeenCalledOnce()

    transitions[0]?.runUpdate()
    transitions[0]?.finish()
    await settle()
    expect(older).not.toHaveBeenCalled()
    expect(root.dataset.preferenceTransition).toBe('language')

    transitions[1]?.runUpdate()
    expect(newer).toHaveBeenCalledOnce()
  })

  it('applies the change at once and drops a stale marker when motion is reduced', () => {
    root.dataset.preferenceTransition = 'theme'
    vi.mocked(motionReduced).mockReturnValue(true)
    const update = vi.fn()
    transitionPreference('theme', update)
    expect(update).toHaveBeenCalledOnce()
    expect(transitions).toHaveLength(0)
    expect(root.dataset.preferenceTransition).toBeUndefined()
  })

  it('applies the change at once when the browser has no view transitions', () => {
    Reflect.deleteProperty(document, 'startViewTransition')
    const update = vi.fn()
    transitionPreference('language', update)
    expect(update).toHaveBeenCalledOnce()
    expect(root.dataset.preferenceTransition).toBeUndefined()
  })

  it('applies the change at once during a render without a document', () => {
    vi.stubGlobal('document', undefined)
    const update = vi.fn()
    expect(() => transitionPreference('theme', update)).not.toThrow()
    expect(update).toHaveBeenCalledOnce()
  })
})
