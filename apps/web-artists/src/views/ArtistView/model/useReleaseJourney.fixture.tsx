import { act, render } from '@testing-library/react'
import { vi } from 'vitest'
import { useReleaseJourney } from './useReleaseJourney'

export type JourneyState = ReturnType<typeof useReleaseJourney>

type Layout = {
  position: string
  top: string
  sectionHeight: number
  pinHeight: number
  sectionTop: number
}

/** Layout the stubbed browser reports; tests change it between measures. */
export const layout: Layout = {
  position: 'sticky',
  top: '10px',
  sectionHeight: 1000,
  pinHeight: 400,
  sectionTop: 10,
}

type ObserverCallback = (entries: { isIntersecting: boolean }[]) => void

export const env = {
  resize: null as (() => void) | null,
  intersect: null as ObserverCallback | null,
  frame: null as FrameRequestCallback | null,
  resizeObserve: vi.fn(),
  resizeDisconnect: vi.fn(),
  intersectObserve: vi.fn(),
  intersectDisconnect: vi.fn(),
  preferenceAdd: vi.fn(),
  preferenceRemove: vi.fn(),
  requestFrame: vi.fn((callback: FrameRequestCallback) => {
    env.frame = callback
    return 7
  }),
  cancelFrame: vi.fn(),
  scrollTo: vi.fn(),
}

class FakeResizeObserver {
  constructor(callback: () => void) {
    env.resize = callback
  }
  observe = env.resizeObserve
  disconnect = env.resizeDisconnect
}

class FakeIntersectionObserver {
  constructor(callback: ObserverCallback) {
    env.intersect = callback
  }
  observe = env.intersectObserve
  disconnect = env.intersectDisconnect
}

export function installEnv() {
  Object.assign(layout, {
    position: 'sticky',
    top: '10px',
    sectionHeight: 1000,
    pinHeight: 400,
    sectionTop: 10,
  })
  env.resize = null
  env.intersect = null
  env.frame = null
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  vi.stubGlobal('requestAnimationFrame', env.requestFrame)
  vi.stubGlobal('cancelAnimationFrame', env.cancelFrame)
  vi.stubGlobal('scrollTo', env.scrollTo)
  vi.stubGlobal('scrollY', 200)
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({
      matches: false,
      addEventListener: env.preferenceAdd,
      removeEventListener: env.preferenceRemove,
    })),
  })
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    () =>
      ({ position: layout.position, top: layout.top }) as CSSStyleDeclaration,
  )
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
    function (this: HTMLElement) {
      return this.dataset.part === 'pin'
        ? layout.pinHeight
        : layout.sectionHeight
    },
  )
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ top: layout.sectionTop }) as DOMRect,
  )
}

export function resetEnv() {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  Reflect.deleteProperty(window, 'matchMedia')
}

type Parts = { section?: boolean; pin?: boolean }

function Journey({
  parts,
  onState,
}: {
  parts: Parts
  onState: (state: JourneyState) => void
}) {
  const state = useReleaseJourney()
  onState(state)
  return (
    <section
      data-part="section"
      data-testid="section"
      ref={parts.section === false ? undefined : state.sectionRef}
    >
      <div
        data-part="pin"
        data-testid="pin"
        ref={parts.pin === false ? undefined : state.pinRef}
      />
    </section>
  )
}

export function renderJourney(parts: Parts = {}) {
  const latest: { current: JourneyState | null } = { current: null }
  const view = render(
    <Journey
      onState={(state) => {
        latest.current = state
      }}
      parts={parts}
    />,
  )
  const state = () => {
    if (!latest.current) throw new Error('Journey did not render')
    return latest.current
  }
  const section = view.getByTestId('section')
  return {
    ...view,
    state,
    section,
    progress: () => section.style.getPropertyValue('--journey-progress'),
    run: (callback: () => void) => act(callback),
  }
}
