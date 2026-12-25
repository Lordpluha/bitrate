/**
 * A minimal hook runtime for specs of hooks built only on `useState` and `useEffect`: the mobile
 * workspace has no React test renderer. A spec swaps React's hooks for `fakeHooks` via
 * `jest.mock('react', ...)`. Rendering is synchronous; effects run after a render when their
 * dependencies changed, the previous cleanup first; a state update renders again, like React.
 */
type EffectSlot = { deps: readonly unknown[] | undefined; cleanup: (() => void) | undefined }
type Instance = { states: unknown[]; effects: EffectSlot[]; requestRender: () => void }
type Frame = { instance: Instance; stateIndex: number; effectIndex: number; pending: Array<() => void> }

const MAX_RENDERS = 50

let activeFrame: Frame | undefined

function currentFrame(): Frame {
  if (!activeFrame) throw new Error('A hook was called outside renderHook')
  return activeFrame
}

function depsChanged(previous: readonly unknown[] | undefined, next: readonly unknown[] | undefined): boolean {
  if (!previous || !next || previous.length !== next.length) return true
  return next.some((dep, index) => !Object.is(dep, previous[index]))
}

function useState<S>(initial: S): [S, (next: S) => void] {
  const frame = currentFrame()
  const index = frame.stateIndex++
  const { states, requestRender } = frame.instance
  if (index >= states.length) states.push(initial)
  const setState = (next: S): void => {
    if (Object.is(states[index], next)) return
    states[index] = next
    requestRender()
  }
  return [states[index] as S, setState]
}

function useEffect(effect: () => unknown, deps?: readonly unknown[]): void {
  const frame = currentFrame()
  const index = frame.effectIndex++
  const { effects } = frame.instance
  const previous = effects[index]
  if (previous && !depsChanged(previous.deps, deps)) return
  frame.pending.push(() => {
    previous?.cleanup?.()
    const cleanup = effect()
    effects[index] = {
      deps,
      cleanup: typeof cleanup === 'function' ? () => void cleanup() : undefined,
    }
  })
}

export const fakeHooks = { useState, useEffect }

export type RenderedHook<P, R> = {
  /** The value of the latest render. */
  readonly current: R
  /** Every rendered value, oldest first. */
  readonly history: readonly R[]
  rerender: (props: P) => void
  unmount: () => void
}

export function renderHook<P, R>(hook: (props: P) => R, initialProps: P): RenderedHook<P, R> {
  let props = initialProps
  let rendering = false
  let dirty = false
  const history: R[] = []
  const instance: Instance = {
    states: [],
    effects: [],
    requestRender: () => {
      dirty = true
      if (!rendering) render()
    },
  }

  function render(): void {
    rendering = true
    try {
      for (let pass = 0; pass === 0 || dirty; pass++) {
        if (pass >= MAX_RENDERS) throw new Error('Too many re-renders')
        dirty = false
        const frame: Frame = { instance, stateIndex: 0, effectIndex: 0, pending: [] }
        activeFrame = frame
        try {
          history.push(hook(props))
        } finally {
          activeFrame = undefined
        }
        for (const run of frame.pending) run()
      }
    } finally {
      rendering = false
    }
  }

  render()

  return {
    get current() {
      return history[history.length - 1] as R
    },
    history,
    rerender: (next) => {
      props = next
      render()
    },
    unmount: () => {
      for (const slot of instance.effects) slot?.cleanup?.()
    },
  }
}
