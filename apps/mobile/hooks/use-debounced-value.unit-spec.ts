import { renderHook } from './use-debounced-value.fixture'
import { useDebouncedValue } from './use-debounced-value'

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  ...jest.requireActual<typeof import('./use-debounced-value.fixture')>('./use-debounced-value.fixture').fakeHooks,
}))

const DELAY_MS = 300

const renderDebounced = (value: string) => renderHook((next: string) => useDebouncedValue(next, DELAY_MS), value)

describe('useDebouncedValue', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('returns the first value right away', () => {
    expect(renderDebounced('a').current).toBe('a')
  })

  it('returns a new value only once the delay has passed', () => {
    const hook = renderDebounced('a')

    hook.rerender('ab')
    jest.advanceTimersByTime(DELAY_MS - 1)
    expect(hook.current).toBe('a')

    jest.advanceTimersByTime(1)
    expect(hook.current).toBe('ab')
  })

  it('restarts the delay while the value keeps changing', () => {
    const hook = renderDebounced('a')

    hook.rerender('ab')
    jest.advanceTimersByTime(DELAY_MS - 100)
    hook.rerender('abc')
    jest.advanceTimersByTime(DELAY_MS - 100)
    expect(hook.current).toBe('a')

    jest.advanceTimersByTime(100)
    expect(hook.current).toBe('abc')
    expect(hook.history).not.toContain('ab')
  })

  it('never applies a value pending when it unmounts', () => {
    const hook = renderDebounced('a')

    hook.rerender('ab')
    hook.unmount()
    jest.advanceTimersByTime(DELAY_MS)

    expect(hook.current).toBe('a')
  })
})
