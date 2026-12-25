import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { POST } = vi.hoisted(() => ({ POST: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: { POST } }))

import { useAcceptLegal } from './useAcceptLegal'

const user = { id: 'u1', legalAcceptedAt: '2026-12-01T00:00:00.000Z' }

const renderAccept = () => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(() => useAcceptLegal(), { wrapper }) }
}

const answer = (status: number, data?: unknown) =>
  POST.mockResolvedValue({ data, response: new Response(null, { status }) })

describe('useAcceptLegal', () => {
  afterEach(() => {
    POST.mockReset()
  })

  it('records the acceptance and caches the refreshed account', async () => {
    answer(200, user)
    const { client, result } = renderAccept()

    await act(async () => {
      await expect(result.current.mutateAsync()).resolves.toEqual(user)
    })

    expect(POST).toHaveBeenCalledWith('/api/v1/auth/legal/accept', {
      body: { acceptLegal: true },
    })
    expect(client.getQueryData(['auth', 'me'])).toEqual(user)
  })

  it('fails when the API refuses', async () => {
    answer(400, user)
    const { client, result } = renderAccept()

    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow(
        'Could not record your acceptance',
      )
    })
    expect(client.getQueryData(['auth', 'me'])).toBeUndefined()
  })

  it('fails when an OK answer carries no account', async () => {
    answer(200)
    const { client, result } = renderAccept()

    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow(
        'Could not record your acceptance',
      )
    })
    expect(client.getQueryData(['auth', 'me'])).toBeUndefined()
  })
})
