import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'
import {
  deferred,
  type FetchResult,
  failedResult,
  okResult,
} from './useTwoFactorSettings.fixture'

type AuthUser = { twoFactorEnabled?: boolean } | null

const doubles = vi.hoisted(() => ({
  auth: { user: null as AuthUser },
  invalidateQueries: vi.fn<(filters: unknown) => Promise<void>>(),
  post: vi.fn<(path: string, init?: unknown) => Promise<FetchResult>>(),
  remove: vi.fn<(path: string, init?: unknown) => Promise<FetchResult>>(),
  showApiErrorToast: vi.fn<(error: unknown, fallback?: string) => void>(),
  showApiSuccessToast: vi.fn<(message: string) => void>(),
}))

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: doubles.invalidateQueries }),
}))
vi.mock('@/shared/api/client', () => ({
  clientFetchClient: { DELETE: doubles.remove, POST: doubles.post },
}))
vi.mock('@/shared/api/feedback', () => ({
  showApiErrorToast: doubles.showApiErrorToast,
  showApiSuccessToast: doubles.showApiSuccessToast,
}))
vi.mock('@/shared/hooks', () => ({ useAuth: () => doubles.auth }))

import { useTwoFactorSettings } from './useTwoFactorSettings'

describe('useTwoFactorSettings — state and setup', () => {
  afterEach(() => {
    doubles.auth.user = null
    vi.clearAllMocks()
  })

  it('starts idle with empty codes and no setup', () => {
    const { result } = renderHook(() => useTwoFactorSettings())
    expect(result.current.isPending).toBe(false)
    expect(result.current.enableCode).toBe('')
    expect(result.current.disableCode).toBe('')
    expect(result.current.setup).toBeNull()
  })

  it('reports 2FA as disabled without a signed-in user', () => {
    const { result } = renderHook(() => useTwoFactorSettings())
    expect(result.current.isEnabled).toBe(false)
  })

  it('reflects the user 2FA flag', () => {
    doubles.auth.user = { twoFactorEnabled: true }
    const { result, rerender } = renderHook(() => useTwoFactorSettings())
    expect(result.current.isEnabled).toBe(true)
    doubles.auth.user = { twoFactorEnabled: false }
    rerender()
    expect(result.current.isEnabled).toBe(false)
  })

  it('updates the codes through the setters', () => {
    const { result } = renderHook(() => useTwoFactorSettings())
    act(() => {
      result.current.setEnableCode('111111')
      result.current.setDisableCode('222222')
    })
    expect(result.current.enableCode).toBe('111111')
    expect(result.current.disableCode).toBe('222222')
  })

  it('is pending while setup is requested and stores the returned setup', async () => {
    const request = deferred<FetchResult>()
    doubles.post.mockReturnValueOnce(request.promise)
    const { result } = renderHook(() => useTwoFactorSettings())
    let started: Promise<void> = Promise.resolve()
    act(() => {
      started = result.current.startSetup()
    })
    expect(result.current.isPending).toBe(true)
    expect(doubles.post).toHaveBeenCalledWith('/api/v1/auth/2fa/setup')
    const setup = { manualCode: 'ABC', qrCodeDataUrl: 'data:qr' }
    await act(async () => {
      request.resolve(okResult(setup))
      await started
    })
    expect(result.current.setup).toEqual(setup)
    expect(result.current.isPending).toBe(false)
    expect(doubles.showApiErrorToast).not.toHaveBeenCalled()
  })

  it('stores null when setup returns no data', async () => {
    doubles.post.mockResolvedValueOnce(okResult(undefined))
    const { result } = renderHook(() => useTwoFactorSettings())
    await act(() => result.current.startSetup())
    expect(result.current.setup).toBeNull()
  })

  it('toasts a failed setup response and keeps setup empty', async () => {
    doubles.post.mockResolvedValueOnce({
      ...failedResult(503),
      data: { manualCode: 'IGNORED' },
    })
    const { result } = renderHook(() => useTwoFactorSettings())
    await act(() => result.current.startSetup())
    expect(result.current.setup).toBeNull()
    expect(result.current.isPending).toBe(false)
    expect(doubles.showApiErrorToast).toHaveBeenCalledTimes(1)
    const [error, fallback] = doubles.showApiErrorToast.mock.calls[0] ?? []
    expect(error).toBeInstanceOf(ApiRequestError)
    expect((error as ApiRequestError).status).toBe(503)
    expect(fallback).toBe('Failed to start 2FA setup')
  })

  it('toasts a rejected setup request and clears pending', async () => {
    const failure = new Error('network')
    doubles.post.mockRejectedValueOnce(failure)
    const { result } = renderHook(() => useTwoFactorSettings())
    await act(() => result.current.startSetup())
    expect(doubles.showApiErrorToast).toHaveBeenCalledWith(
      failure,
      'Failed to start 2FA setup',
    )
    expect(result.current.isPending).toBe(false)
  })
})
