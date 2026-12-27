import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ clientFetchClient: { GET } }))

import { ApiRequestError } from '@/shared/api/errors'
import {
  almostStaleMs,
  discoveryHookCases,
  failedResponse,
  okResponse,
  renderWithClient,
} from './hooks.fixtures'

describe.each(discoveryHookCases)('$name', (testCase) => {
  beforeEach(() => {
    GET.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads the parsed page from its endpoint', async () => {
    GET.mockResolvedValue(okResponse(testCase.payload))
    const { result } = renderWithClient(testCase.render)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(testCase.payload)
    const call = testCase.init
      ? [testCase.path, testCase.init]
      : [testCase.path]
    expect(GET).toHaveBeenCalledWith(...call)
  })

  it('fails with the API status when the request is refused', async () => {
    GET.mockResolvedValue(failedResponse(503))
    const { result } = renderWithClient(testCase.render)

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
    expect(result.current.error).toMatchObject({ status: 503 })
  })

  it('stays fresh for its whole cache window', async () => {
    GET.mockResolvedValue(okResponse(testCase.payload))
    const { rerender, result } = renderWithClient(testCase.render)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + almostStaleMs(testCase))
    rerender()

    expect(result.current.isStale).toBe(false)
  })
})
