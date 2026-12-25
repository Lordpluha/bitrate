import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRegistration } from './useRegistration'

/** The API client captures `fetch` when it is created, so the stub goes in before it loads. */
const fetchMock = vi.hoisted(() => {
  const mock = vi.fn<typeof fetch>()
  globalThis.fetch = mock
  return mock
})

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const signUp = {
  acceptArtistAgreement: true,
  acceptLegal: true,
  email: 'artist@bitrate.me',
  password: 'correct-horse-7',
}

const setup = (options?: Parameters<typeof useRegistration>[0]) => {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useRegistration(options), { wrapper })
  return { result, invalidate }
}

afterEach(() => {
  fetchMock.mockReset()
})

describe('useRegistration callbacks', () => {
  it('refreshes the artist session and tells the caller after signing up', async () => {
    fetchMock.mockResolvedValue(json({ id: 'artist-1' }, 201))
    const onSuccess = vi.fn()
    const { result, invalidate } = setup({ onSuccess })

    result.current.mutate(signUp)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['auth', 'artist'] })
    expect(onSuccess).toHaveBeenCalledWith(
      { id: 'artist-1' },
      signUp,
      undefined,
      undefined,
    )
  })

  it('succeeds without caller callbacks', async () => {
    fetchMock.mockResolvedValue(json({ id: 'artist-1' }, 201))
    const { result } = setup({})

    result.current.mutate(signUp)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it.each([
    [
      'the first of several API messages',
      { message: ['taken', 'weak'] },
      'taken',
    ],
    ['the API message', { message: 'taken' }, 'taken'],
    ['a generic failure without one', {}, 'auth.registration.failed'],
  ])('reports %s', async (_label, body, message) => {
    fetchMock.mockResolvedValue(json(body, 400))
    const onError = vi.fn()
    const { result } = setup({ onError })

    result.current.mutate(signUp)

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe(message)
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message }),
      signUp,
      undefined,
      undefined,
    )
  })

  it('rejects with the original failure without caller callbacks', async () => {
    fetchMock.mockResolvedValue(json({ message: 'taken' }, 400))
    const { result } = setup({})

    await expect(result.current.mutateAsync(signUp)).rejects.toThrow('taken')
  })
})
