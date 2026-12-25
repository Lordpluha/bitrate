import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  type FetchResult,
  failedResult,
  formEvent,
  okResult,
} from './useTwoFactorSettings.fixture'

const doubles = vi.hoisted(() => ({
  auth: { user: null },
  post: vi.fn<(path: string, init?: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))
vi.mock('@/shared/api/client', () => ({
  clientFetchClient: { DELETE: vi.fn(), POST: doubles.post },
}))
vi.mock('@/shared/api/feedback', () => ({
  showApiErrorToast: vi.fn(),
  showApiSuccessToast: vi.fn(),
}))
vi.mock('@/shared/hooks', () => ({ useAuth: () => doubles.auth }))

import { useTwoFactorSettings } from './useTwoFactorSettings'

const SETUP = { manualCode: 'ABC', qrCodeDataUrl: 'data:qr' }

const renderWithSetup = async () => {
  doubles.post.mockResolvedValueOnce(okResult(SETUP))
  const rendered = renderHook(() => useTwoFactorSettings())
  await act(() => rendered.result.current.startSetup())
  act(() => rendered.result.current.setEnableCode('123456'))
  return rendered.result
}

describe('useTwoFactorSettings — enable and the pending setup', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('clears the setup once 2FA is enabled', async () => {
    const result = await renderWithSetup()
    expect(result.current.setup).toEqual(SETUP)
    doubles.post.mockResolvedValueOnce(okResult())
    await act(() => result.current.enable(formEvent(vi.fn())))
    expect(result.current.setup).toBeNull()
  })

  it('keeps the setup when enabling fails', async () => {
    const result = await renderWithSetup()
    doubles.post.mockResolvedValueOnce(failedResult(400))
    await act(() => result.current.enable(formEvent(vi.fn())))
    expect(result.current.setup).toEqual(SETUP)
  })
})
