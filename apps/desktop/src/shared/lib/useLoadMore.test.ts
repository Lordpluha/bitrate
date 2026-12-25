import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type LoadMoreInput, useLoadMore } from './useLoadMore'

type Watcher = {
  callback: IntersectionObserverCallback
  options?: IntersectionObserverInit
  observed: Element[]
  disconnected: boolean
}

const watchers: Watcher[] = []

class FakeIntersectionObserver {
  readonly watcher: Watcher

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.watcher = { callback, options, observed: [], disconnected: false }
    watchers.push(this.watcher)
  }

  observe(target: Element) {
    this.watcher.observed.push(target)
  }

  disconnect() {
    this.watcher.disconnected = true
  }
}

const entry = (isIntersecting: boolean): IntersectionObserverEntry =>
  ({ isIntersecting }) as IntersectionObserverEntry

/** Reports the given visibility to the most recent watcher. */
const report = (...visible: boolean[]) => {
  const watcher = watchers.at(-1)
  if (!watcher) throw new Error('nothing is being watched')
  watcher.callback(visible.map(entry), {} as IntersectionObserver)
}

const sentinel = document.createElement('div')
let attach: ((element: HTMLElement | null) => void) | undefined

const Probe = (props: LoadMoreInput) => {
  attach = useLoadMore(props)
  return null
}

let root: Root | undefined

const render = (props: LoadMoreInput, withSentinel = true) => {
  root ??= createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe, props)))
  if (withSentinel) act(() => attach?.(sentinel))
}

const fetchNextPage = vi.fn()
const ready = (): LoadMoreInput => ({ hasNextPage: true, isFetchingNextPage: false, fetchNextPage })

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  fetchNextPage.mockReset()
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  attach = undefined
  watchers.length = 0
  vi.unstubAllGlobals()
})

describe('useLoadMore', () => {
  it('watches the sentinel a little before it reaches the viewport', () => {
    render(ready())

    expect(watchers).toHaveLength(1)
    expect(watchers[0]?.observed).toEqual([sentinel])
    expect(watchers[0]?.options).toEqual({ rootMargin: '400px' })
  })

  it('fetches the next page when the sentinel comes near', () => {
    render(ready())

    report(false, true)

    expect(fetchNextPage).toHaveBeenCalledTimes(1)
  })

  it('does not fetch while the sentinel is still far away', () => {
    render(ready())

    report(false)
    report()

    expect(fetchNextPage).not.toHaveBeenCalled()
  })

  it('watches nothing until the sentinel is attached', () => {
    render(ready(), false)

    expect(watchers).toHaveLength(0)
  })

  it('watches nothing when there is no next page', () => {
    render({ ...ready(), hasNextPage: false })

    expect(watchers).toHaveLength(0)
  })

  it('watches nothing while a page is already loading', () => {
    render({ ...ready(), isFetchingNextPage: true })

    expect(watchers).toHaveLength(0)
  })

  it('pauses while a page loads and resumes after it', () => {
    render(ready())
    render({ ...ready(), isFetchingNextPage: true })

    expect(watchers).toHaveLength(1)
    expect(watchers[0]?.disconnected).toBe(true)

    render(ready())

    expect(watchers).toHaveLength(2)
    expect(watchers[1]?.disconnected).toBe(false)
  })

  it('stops watching once unmounted', () => {
    render(ready())

    act(() => root?.unmount())
    root = undefined

    expect(watchers[0]?.disconnected).toBe(true)
  })
})
