import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useLogin } from './useLogin'

const post = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({
  clientFetchClient: { POST: post },
}))

type Options = Parameters<typeof useLogin>[0]

const credentials = { email: 'artist@example.com', password: 'secret' }
const artistKey = ['auth', 'artist']
const otherKey = ['releases']

function respond(data: unknown, error?: unknown) {
  post.mockResolvedValue({ data, error, response: new Response(null) })
}

function login(options?: Options) {
  const client = new QueryClient()
  client.setQueryData(artistKey, { id: 'artist-1' })
  client.setQueryData(otherKey, [])
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useLogin(options), { wrapper })
  return {
    client,
    result: hook.result.current.mutateAsync(credentials),
  }
}

describe('useLogin', () => {
  beforeEach(() => {
    post.mockReset()
  })

  it('signs in with the submitted credentials', async () => {
    respond(undefined)
    const { result } = login()
    await expect(result).resolves.toBeUndefined()
    expect(post).toHaveBeenCalledWith('/api/v1/artists/auth/login', {
      body: credentials,
    })
  })

  it('refreshes the signed-in artist and tells the caller', async () => {
    respond(undefined)
    const onSuccess = vi.fn()
    const { client, result } = login({ onSuccess })
    await result
    expect(client.getQueryState(artistKey)?.isInvalidated).toBe(true)
    expect(client.getQueryState(otherKey)?.isInvalidated).toBe(false)
    expect(onSuccess).toHaveBeenCalledWith(undefined)
  })

  it('passes a two-factor challenge on', async () => {
    respond({ requires2fa: true })
    const onSuccess = vi.fn()
    const { result } = login({ onSuccess })
    await expect(result).resolves.toEqual({ requires2fa: true })
    expect(onSuccess).toHaveBeenCalledWith({ requires2fa: true })
  })

  it.each([
    ['an empty body', {}],
    ['a declined challenge', { requires2fa: false }],
  ])('rejects %s as an unexpected response', async (_case, data) => {
    respond(data)
    await expect(login().result).rejects.toThrow('Unexpected sign-in response')
  })

  it('succeeds without callbacks', async () => {
    respond(undefined)
    await expect(login({}).result).resolves.toBeUndefined()
  })

  it.each([
    ['a message', { message: 'Invalid credentials' }, 'Invalid credentials'],
    [
      'the first of several messages',
      { message: ['Too many attempts', 'Try later'] },
      'Too many attempts',
    ],
  ])('explains a failure with %s', async (_case, error, message) => {
    respond(undefined, error)
    const onError = vi.fn()
    const { client, result } = login({ onError })
    await expect(result).rejects.toThrow(new Error(message))
    expect(onError).toHaveBeenCalledWith(new Error(message))
    expect(client.getQueryState(artistKey)?.isInvalidated).toBe(false)
  })

  it.each([
    ['without a message', {}],
    ['with an unreadable message', { message: 42 }],
  ])('falls back to a generic failure %s', async (_case, error) => {
    respond(undefined, error)
    await expect(login().result).rejects.toThrow(new Error('Login failed'))
  })

  it('reports the failure without callbacks', async () => {
    respond(undefined, { message: 'Invalid credentials' })
    await expect(login({}).result).rejects.toThrow(
      new Error('Invalid credentials'),
    )
  })
})
