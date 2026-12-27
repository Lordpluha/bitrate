import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { useLandingSignal } from './useLandingSignal'

type Signal = ReturnType<typeof useLandingSignal>
export type Layout = Signal['layout']
type FrameCallback = (time: number) => void
type Box = { left: number; top: number; width: number; height: number }

const SECTIONS = {
  hero: '#landing-hero',
  journey: '#landing-signal-flow',
  response: '#landing-features',
  cover: '.artist-finale-cover-stage',
} as const
export type Section = keyof typeof SECTIONS

/** Client rects: the landing starts 100px down and 50px in, 1000×4000. */
export const geometry: Record<'root' | 'container' | Section, Box> = {
  root: { left: 50, top: 100, width: 1000, height: 4000 },
  container: { left: 50, top: -200, width: 1000, height: 4000 },
  hero: { left: 50, top: 100, width: 1000, height: 500 },
  journey: { left: 50, top: 1100, width: 1000, height: 1000 },
  response: { left: 50, top: 2600, width: 1000, height: 500 },
  cover: { left: 450, top: 3600, width: 200, height: 100 },
}
const initialGeometry = structuredClone(geometry)

export const SPINE_LENGTH = 4096

export const signal = {
  layouts: [] as Layout[],
  frames: [] as FrameCallback[],
  observers: [] as FakeResizeObserver[],
  elements: {} as Record<'root' | Section, Element>,
  preference: new EventTarget(),
}

export class FakeResizeObserver {
  readonly observe = vi.fn()
  readonly disconnect = vi.fn()
  constructor(readonly callback: () => void) {
    signal.observers.push(this)
  }
}

function boxOf(element: Element): Box | undefined {
  if (element.matches('.probe-signal')) return geometry.container
  if (element.matches('.artist-landing')) return geometry.root
  const section = (Object.keys(SECTIONS) as Section[]).find((key) =>
    element.matches(SECTIONS[key]),
  )
  return section ? geometry[section] : undefined
}

function toRect({ left, top, width, height }: Box) {
  return {
    left,
    top,
    width,
    height,
    x: left,
    y: top,
    right: left + width,
    bottom: top + height,
  } as DOMRect
}

let frameId = 0

export function installSignalEnvironment() {
  Object.assign(geometry, structuredClone(initialGeometry))
  signal.layouts = []
  signal.frames = []
  signal.observers = []
  signal.preference = Object.assign(new EventTarget(), { matches: false })
  frameId = 0
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameCallback) => {
      signal.frames.push(callback)
      frameId += 1
      return frameId
    }),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => signal.preference as unknown as MediaQueryList),
  )
  vi.stubGlobal('innerHeight', 1000)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const box = boxOf(this)
      return box
        ? toRect(box)
        : toRect({ left: 0, top: 0, width: 0, height: 0 })
    },
  )
  // A straight spine: the point at length d sits at (2d, d).
  Object.defineProperty(SVGElement.prototype, 'getTotalLength', {
    configurable: true,
    value: () => SPINE_LENGTH,
  })
  Object.defineProperty(SVGElement.prototype, 'getPointAtLength', {
    configurable: true,
    value: (distance: number) => ({ x: distance * 2, y: distance }),
  })
}

export function removeSignalEnvironment() {
  signal.elements.root?.remove()
  Reflect.deleteProperty(SVGElement.prototype, 'getTotalLength')
  Reflect.deleteProperty(SVGElement.prototype, 'getPointAtLength')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
}

export function runFrames() {
  const pending = signal.frames
  signal.frames = []
  for (const callback of pending) callback(0)
}

type ProbeOptions = {
  insideLanding?: boolean
  missing?: Section
  attachContainer?: boolean
  attachSpine?: boolean
  attachHead?: boolean
}

function Probe({
  attachContainer = true,
  attachSpine = true,
  attachHead = true,
}: ProbeOptions) {
  const { containerRef, spineRef, headRef, layout } = useLandingSignal()
  signal.layouts.push(layout)
  return (
    <div className="probe-signal" ref={attachContainer ? containerRef : null}>
      <svg aria-hidden="true">
        <path ref={attachSpine ? spineRef : null} />
        <g ref={attachHead ? headRef : null} />
      </svg>
    </div>
  )
}

function createSection(section: Section): Element {
  const element = document.createElement('section')
  const selector = SECTIONS[section]
  if (selector.startsWith('#')) element.id = selector.slice(1)
  else element.className = selector.slice(1)
  return element
}

/** Mounts the hook inside a landing page made of the four measured sections. */
export function mountSignal(options: ProbeOptions = {}) {
  const root = document.createElement('div')
  root.className =
    options.insideLanding === false ? 'other-page' : 'artist-landing'
  signal.elements = {
    root,
    hero: createSection('hero'),
    journey: createSection('journey'),
    response: createSection('response'),
    cover: createSection('cover'),
  }
  for (const section of Object.keys(SECTIONS) as Section[]) {
    if (section !== options.missing) root.append(signal.elements[section])
  }
  const host = document.createElement('div')
  root.append(host)
  document.body.append(root)
  return render(<Probe {...options} />, { container: host })
}

export function latestLayout() {
  return signal.layouts[signal.layouts.length - 1]
}

export function probe() {
  const container = document.querySelector<HTMLElement>('.probe-signal')
  const head = container?.querySelector('g')
  return {
    position: container?.style.getPropertyValue('--signal-position') ?? '',
    transform: head?.getAttribute('transform') ?? null,
  }
}
