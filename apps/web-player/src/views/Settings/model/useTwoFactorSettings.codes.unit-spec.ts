import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'
import { apiQueryKeys } from '@/shared/api/queryKeys'
import {
  deferred,
  type FetchResult,
  failedResult,
  formEvent,
  okResult,
} from './useTwoFactorSettings.fixture'

const doubles = vi.hoisted(() => ({
  auth: { user: null },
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

type Hook = ReturnType<typeof useTwoFactorSettings>

const flows = [
  {
    action: 'enable',
    fetcher: doubles.post,
    failure: 'Failed to enable 2FA',
    path: '/api/v1/auth/2fa/enable',
    readCode: (hook: Hook) => hook.enableCode,
    run: (hook: Hook, event: ReturnType<typeof formEvent>) =>
      hook.enable(event),
    setCode: (hook: Hook, code: string) => hook.setEnableCode(code),
    success: '2FA enabled',
  },
  {
    action: 'disable',
    fetcher: doubles.remove,
    failure: 'Failed to disable 2FA',
    path: '/api/v1/auth/2fa/disable',
    readCode: (hook: Hook) => hook.disableCode,
    run: (hook: Hook, event: ReturnType<typeof formEvent>) =>
      hook.disable(event),
    setCode: (hook: Hook, code: string) => hook.setDisableCode(code),
    success: '2FA disabled',
  },
] as const

describe.each(flows)('useTwoFactorSettings — $action', (flow) => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  const submit = async (code: string) => {
    const preventDefault = vi.fn()
    const rendered = renderHook(() => useTwoFactorSettings())
    act(() => flow.setCode(rendered.result.current, code))
    await act(() =>
      flow.run(rendered.result.current, formEvent(preventDefault)),
    )
    return { preventDefault, result: rendered.result }
  }

  it.each(['12345', '1234567', 'abcdef', '12345a', 'a123456', '123456a', ''])(
    'rejects the code %j without calling the API',
    async (code) => {
      const { preventDefault } = await submit(code)
      expect(preventDefault).toHaveBeenCalled()
      expect(doubles.showApiErrorToast).toHaveBeenCalledTimes(1)
      const [error] = doubles.showApiErrorToast.mock.calls[0] ?? []
      expect(error).toBeInstanceOf(Error)
      expect(error).toHaveProperty('message', 'Enter the 6-digit 2FA code.')
      expect(flow.fetcher).not.toHaveBeenCalled()
    },
  )

  it('prevents the native form submit for a valid code', async () => {
    flow.fetcher.mockResolvedValueOnce(okResult())
    const { preventDefault } = await submit('123456')
    expect(preventDefault).toHaveBeenCalled()
  })

  it('sends the trimmed code, clears it, refreshes the user and toasts', async () => {
    flow.fetcher.mockResolvedValueOnce(okResult())
    const { result } = await submit('  654321  ')
    expect(flow.fetcher).toHaveBeenCalledWith(flow.path, {
      body: { code: '654321' },
    })
    expect(flow.readCode(result.current)).toBe('')
    expect(doubles.invalidateQueries).toHaveBeenCalledWith({
      queryKey: apiQueryKeys.auth.me,
    })
    expect(doubles.showApiSuccessToast).toHaveBeenCalledWith(flow.success)
    expect(doubles.showApiErrorToast).not.toHaveBeenCalled()
    expect(result.current.isPending).toBe(false)
  })

  it('is pending while the request is in flight', async () => {
    const request = deferred<FetchResult>()
    flow.fetcher.mockReturnValueOnce(request.promise)
    const { result } = renderHook(() => useTwoFactorSettings())
    act(() => flow.setCode(result.current, '123456'))
    let done: Promise<void> = Promise.resolve()
    act(() => {
      done = flow.run(result.current, formEvent(vi.fn()))
    })
    expect(result.current.isPending).toBe(true)
    await act(async () => {
      request.resolve(okResult())
      await done
    })
    expect(result.current.isPending).toBe(false)
  })

  it('toasts a failed response, keeps the code and skips the refresh', async () => {
    flow.fetcher.mockResolvedValueOnce(failedResult(400))
    const { result } = await submit('123456')
    expect(doubles.showApiErrorToast).toHaveBeenCalledTimes(1)
    const [error, fallback] = doubles.showApiErrorToast.mock.calls[0] ?? []
    expect(error).toBeInstanceOf(ApiRequestError)
    expect((error as ApiRequestError).status).toBe(400)
    expect(fallback).toBe(flow.failure)
    expect(flow.readCode(result.current)).toBe('123456')
    expect(doubles.invalidateQueries).not.toHaveBeenCalled()
    expect(doubles.showApiSuccessToast).not.toHaveBeenCalled()
    expect(result.current.isPending).toBe(false)
  })

  it('toasts a rejected request and clears pending', async () => {
    const failure = new Error('network')
    flow.fetcher.mockRejectedValueOnce(failure)
    const { result } = await submit('123456')
    expect(doubles.showApiErrorToast).toHaveBeenCalledWith(
      failure,
      flow.failure,
    )
    expect(result.current.isPending).toBe(false)
  })
})
