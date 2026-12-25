import { type Mock, vi } from 'vitest'

export type FakeFloatingWindow = Window & {
  closed: boolean
  close: Mock<() => void>
  focus: Mock<() => void>
  firePagehide: () => void
  listenerOptions: () => AddEventListenerOptions | boolean | undefined
}

/** Minimal popup window double for useFloatingPlayerWindow specs. */
export const createFakeFloatingWindow = (): FakeFloatingWindow => {
  let pagehide: (() => void) | undefined
  let options: AddEventListenerOptions | boolean | undefined
  const fake = {
    closed: false,
    close: vi.fn<() => void>(),
    focus: vi.fn<() => void>(),
    document: { title: '' },
    addEventListener: (
      type: string,
      listener: () => void,
      listenerOptions?: AddEventListenerOptions | boolean,
    ) => {
      if (type !== 'pagehide') return
      pagehide = listener
      options = listenerOptions
    },
    firePagehide: () => pagehide?.(),
    listenerOptions: () => options,
  }
  return fake as unknown as FakeFloatingWindow
}
