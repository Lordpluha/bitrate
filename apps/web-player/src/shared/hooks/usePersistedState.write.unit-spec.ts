import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePersistedState } from './usePersistedState'

type Props = { key: string }

const renderPersisted = (initialProps: Props) =>
  renderHook((props: Props) => usePersistedState(props.key, 'initial'), {
    initialProps,
  })

describe('usePersistedState writing', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('persists every new value under the key', () => {
    const { result } = renderPersisted({ key: 'volume' })

    act(() => {
      result.current[1]('first')
    })
    expect(localStorage.getItem('volume')).toBe(JSON.stringify('first'))

    act(() => {
      result.current[1]('second')
    })
    expect(localStorage.getItem('volume')).toBe(JSON.stringify('second'))
  })

  it('keeps working when storage rejects the write', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    const { result } = renderPersisted({ key: 'volume' })

    act(() => {
      result.current[1]('next')
    })

    expect(result.current[0]).toBe('next')
    expect(warn).toHaveBeenCalled()
  })

  it('clears the stored value of the current key', () => {
    const { rerender, result } = renderPersisted({ key: 'a' })
    act(() => {
      result.current[1]('value')
    })
    rerender({ key: 'b' })
    expect(localStorage.getItem('b')).toBe(JSON.stringify('value'))

    act(() => {
      result.current[2]()
    })

    expect(localStorage.getItem('b')).toBeNull()
  })
})
