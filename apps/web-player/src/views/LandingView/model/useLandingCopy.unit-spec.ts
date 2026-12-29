import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { useI18n } = vi.hoisted(() => ({ useI18n: vi.fn() }))

vi.mock('@shared/i18n', () => ({ useI18n }))

import { useLandingCopy } from './useLandingCopy'

describe('useLandingCopy', () => {
  afterEach(() => {
    useI18n.mockReset()
  })

  it('follows the app locale when it changes', () => {
    useI18n.mockReturnValue({ locale: 'en' })
    const { result, rerender } = renderHook(() => useLandingCopy())
    expect(result.current('team.open_in_repo')).toBe('Open in repo')

    useI18n.mockReturnValue({ locale: 'uk' })
    rerender()
    expect(result.current('team.open_in_repo')).toBe('Відкрити в репозиторії')
  })

  it('keeps the same copy function while the locale stays the same', () => {
    useI18n.mockReturnValue({ locale: 'en' })
    const { result, rerender } = renderHook(() => useLandingCopy())
    const first = result.current
    rerender()
    expect(result.current).toBe(first)
  })
})
