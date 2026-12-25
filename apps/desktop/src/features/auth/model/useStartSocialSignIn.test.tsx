import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { beginSocialSignIn } from './beginSocialSignIn'
import { useStartSocialSignIn } from './useStartSocialSignIn'

vi.mock('./beginSocialSignIn', () => ({ beginSocialSignIn: vi.fn(() => Promise.resolve()) }))

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
)

describe('useStartSocialSignIn', () => {
  it('starts the chosen provider and reports when the browser opened', async () => {
    const { result } = renderHook(() => useStartSocialSignIn(), { wrapper })

    act(() => result.current.mutate('facebook'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(vi.mocked(beginSocialSignIn).mock.calls[0]?.[0]).toBe('facebook')
  })
})
