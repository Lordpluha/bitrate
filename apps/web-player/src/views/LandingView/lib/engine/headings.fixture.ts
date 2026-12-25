import { createPointerStore, type EngineContext } from './context'
import { mountHeadings } from './headings'

/** Mounts the headline effects on a fresh landing root built from `html`. */
export const mountHeadingsHarness = (html: string) => {
  const root = document.createElement('div')
  root.innerHTML = html
  document.body.append(root)
  const controller = new AbortController()
  const disposers: (() => void)[] = []
  const ctx: EngineContext = {
    root,
    scenes: [],
    copy: (key) => `copy:${key}`,
    reduce: false,
    tall: false,
    state: { index: 0, animating: false, dragging: false, intro: false },
    pointer: createPointerStore({ signal: controller.signal }),
    signal: controller.signal,
    onDispose: (fn) => {
      disposers.push(fn)
    },
  }
  const api = mountHeadings(ctx)
  const dispose = () => {
    controller.abort()
    for (const fn of disposers) fn()
  }
  const teardown = () => {
    dispose()
    root.remove()
  }
  return { root, api, dispose, teardown }
}

/** The characters of an element as the split left them, one string per word span. */
export const words = (el: Element) =>
  [...el.querySelectorAll(':scope > span')].map((w) =>
    [...w.querySelectorAll('.char')].map((c) => c.textContent).join(''),
  )
