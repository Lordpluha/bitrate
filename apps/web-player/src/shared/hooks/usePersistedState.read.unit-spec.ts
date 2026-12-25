import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePersistedState } from './usePersistedState'

type Props = { key: string }

const renderPersisted = (initialProps: Props) =>
  renderHook((props: Props) => usePersistedState(props.key, 'initial'), {
    initialProps,
  })

describe('usePersistedState reading', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('is not hydrated on the first render, then hydrated', () => {
    const hydration: boolean[] = []
    const { result } = renderHook(() => {
      const value = usePersistedState('volume', 'initial')
      hydration.push(value[3])
      return value
    })

    expect(hydration[0]).toBe(false)
    expect(result.current[3]).toBe(true)
  })

  it('restores the value stored under the key', () => {
    localStorage.setItem('volume', JSON.stringify('stored'))

    const { result } = renderPersisted({ key: 'volume' })

    expect(result.current[0]).toBe('stored')
  })

  it('keeps the initial value when nothing is stored', () => {
    const { result } = renderPersisted({ key: 'volume' })

    expect(result.current[0]).toBe('initial')
    expect(result.current[3]).toBe(true)
  })

  it('never overwrites a stored value with the initial one', () => {
    localStorage.setItem('volume', JSON.stringify('stored'))
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    renderPersisted({ key: 'volume' })

    expect(setItem).not.toHaveBeenCalledWith(
      'volume',
      JSON.stringify('initial'),
    )
    expect(localStorage.getItem('volume')).toBe(JSON.stringify('stored'))
  })

  it('keeps the initial value and still hydrates when the stored value is corrupt', () => {
    localStorage.setItem('volume', '{not json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const { result } = renderPersisted({ key: 'volume' })

    expect(result.current[0]).toBe('initial')
    expect(result.current[3]).toBe(true)
    expect(warn).toHaveBeenCalled()
  })

  it('reads the new key when the key changes', () => {
    localStorage.setItem('a', JSON.stringify('from a'))
    localStorage.setItem('b', JSON.stringify('from b'))
    const { rerender, result } = renderPersisted({ key: 'a' })

    rerender({ key: 'b' })

    expect(result.current[0]).toBe('from b')
  })
})
