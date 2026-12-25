import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { vi } from 'vitest'
import { useServiceStatus } from './useServiceStatus'

/** The parts of the API readiness query the hook reads. */
export type ApiReadiness = {
  isPending: boolean
  isSuccess: boolean
  error: unknown
  dataUpdatedAt: number
  errorUpdatedAt: number
}

export const apiPending: ApiReadiness = {
  isPending: true,
  isSuccess: false,
  error: null,
  dataUpdatedAt: 0,
  errorUpdatedAt: 0,
}

export const apiReady: ApiReadiness = {
  isPending: false,
  isSuccess: true,
  error: null,
  dataUpdatedAt: 5_000,
  errorUpdatedAt: 0,
}

export const fetchMock =
  vi.fn<(...args: Parameters<typeof fetch>) => Promise<Response>>()

/** The web player's health route answering with `body` and `status`. */
export const healthAnswers = ({
  body,
  status = 200,
}: {
  body: unknown
  status?: number
}) =>
  fetchMock.mockImplementation(
    async () => new Response(JSON.stringify(body), { status }),
  )

/** Lets pending promises and timers up to `ms` settle under fake timers. */
export const advance = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

export const renderStatus = () => {
  const client = new QueryClient()
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(() => useServiceStatus(), { wrapper }) }
}

/** Puts the tab in the foreground or background for react-query's interval. */
export const setTabVisible = (visible: boolean | undefined) =>
  act(() => {
    focusManager.setFocused(visible)
  })
