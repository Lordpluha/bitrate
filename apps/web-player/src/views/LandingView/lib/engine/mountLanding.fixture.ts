import { vi } from 'vitest'
import type { LandingCopy } from '../../model/copy'
import { mountLanding } from './mountLanding'
import { engine } from './mountLanding.engine.fixture'

const setViewport = ({ width, height }: { width: number; height: number }) => {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  })
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    writable: true,
    value: height,
  })
}

export const resize = (size: { width: number; height: number }) => {
  setViewport(size)
  window.dispatchEvent(new Event('resize'))
}

const stubReducedMotion = (reduce: boolean) => {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: query === '(prefers-reduced-motion: reduce)' && reduce,
      }) as MediaQueryList,
  )
}

type MountOptions = {
  width?: number
  height?: number
  reduce?: boolean
  canvas?: boolean
}

const teardowns: (() => void)[] = []

/** Mounts the landing on a root with two scenes and returns what the engine was given. */
export const mountHarness = ({
  width = 1296,
  height = 810,
  reduce = false,
  canvas = false,
}: MountOptions = {}) => {
  setViewport({ width, height })
  stubReducedMotion(reduce)
  const root = document.createElement('div')
  root.innerHTML = `<section class="scene"><p>a</p></section><section class="scene"></section>${
    canvas ? '<canvas id="stage"></canvas>' : ''
  }`
  document.body.append(root)
  const copy: LandingCopy = (key) => `copy:${key}`
  const onModeChange = vi.fn<() => void>()
  const unmount = mountLanding({ root, copy, onModeChange })
  let mounted = true
  /** Unmounts once; `cleanupHarness` calls it again for tests that did not. */
  const teardown = () => {
    if (!mounted) return
    mounted = false
    unmount()
  }
  teardowns.push(teardown)
  const ctx = engine.mountPointer.mock.calls[0]?.[0]
  const deps = engine.mountScenes.mock.calls[0]?.[1]
  if (!ctx || !deps) throw new Error('mountLanding did not mount the engine')
  return { root, copy, onModeChange, teardown, ctx, deps }
}

export const cleanupHarness = () => {
  for (const teardown of teardowns.splice(0)) teardown()
  document.body.replaceChildren()
  document.documentElement.className = ''
  vi.unstubAllGlobals()
}
