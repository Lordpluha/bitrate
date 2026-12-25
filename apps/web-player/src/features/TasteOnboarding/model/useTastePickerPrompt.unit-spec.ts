import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const router = vi.hoisted(() => ({ push: vi.fn() }))
const auth = vi.hoisted(() => ({ isAuthenticated: true }))
const picker = vi.hoisted(() => ({
  data: { status: 'PENDING' } as { status: string } | undefined,
  enabledWith: [] as boolean[],
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/main',
  useRouter: () => router,
}))
vi.mock('@/shared/hooks', () => ({ useAuth: () => auth }))
vi.mock('@entities/Taste', () => ({
  useTastePicker: ({ enabled }: { enabled: boolean }) => {
    picker.enabledWith.push(enabled)
    return { data: picker.data }
  },
}))

import { useTastePickerPrompt } from './useTastePickerPrompt'

describe('useTastePickerPrompt', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.sessionStorage.clear()
    auth.isAuthenticated = true
    picker.data = { status: 'PENDING' }
    picker.enabledWith = []
  })

  it('opens the picker once for a listener who has not answered it', () => {
    renderHook(() => useTastePickerPrompt())
    renderHook(() => useTastePickerPrompt())

    expect(router.push).toHaveBeenCalledTimes(1)
    expect(router.push).toHaveBeenCalledWith('/main/taste')
  })

  it('never opens it for a guest, and does not ask the API', () => {
    auth.isAuthenticated = false

    renderHook(() => useTastePickerPrompt())

    expect(router.push).not.toHaveBeenCalled()
    expect(picker.enabledWith).toEqual([false])
  })

  it('leaves alone a listener who already saved or skipped it', () => {
    picker.data = { status: 'SKIPPED' }

    renderHook(() => useTastePickerPrompt())

    expect(router.push).not.toHaveBeenCalled()
  })
})
