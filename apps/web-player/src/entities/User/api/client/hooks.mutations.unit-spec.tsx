import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock(
  '@shared/api/client',
  async () => (await import('./hooks.fixtures')).apiClientMock,
)

import { ApiRequestError } from '@shared/api/errors'
import { getApiUrl } from '@shared/utils/mediaUrl'
import {
  useFollowUser,
  useUnfollowUser,
  useUpdateUser,
  useUploadUserAvatar,
} from './hooks'
import { api, publicUser, renderWithClient, userRow } from './hooks.fixtures'

const me = ['auth', 'me']
const signedIn = { email: 'me@example.com', id: 'u1', username: 'old' }

beforeEach(() => {
  vi.clearAllMocks()
})

const rename = { body: { username: 'x' } }
const follow = { params: { path: { id: 'u2' } } }

describe.each([
  { hook: useFollowUser, method: 'POST' as const, name: 'useFollowUser' },
  { hook: useUnfollowUser, method: 'DELETE' as const, name: 'useUnfollowUser' },
])('$name', ({ hook, method }) => {
  it('calls the follow endpoint and refreshes followed people', async () => {
    api[method].mockResolvedValue({ data: undefined, error: undefined })
    const { client, result } = renderWithClient(hook)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync(follow))

    expect(api[method]).toHaveBeenCalledWith(
      '/api/v1/users/{id}/follow',
      follow,
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['users', 'following'],
    })
  })

  it('gives the error toast a follow message', async () => {
    api[method].mockResolvedValue({ data: undefined, error: new Error('no') })
    const { client, result } = renderWithClient(hook)

    await act(() => result.current.mutateAsync(follow).catch(() => undefined))

    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Could not update follow state',
    })
  })
})

describe('useUpdateUser', () => {
  it('writes the saved profile into the signed-in user and refreshes username lookups', async () => {
    api.PUT.mockResolvedValue({ data: userRow('u1'), error: undefined })
    const { client, result } = renderWithClient(useUpdateUser)
    client.setQueryData(me, signedIn)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync(rename))

    expect(client.getQueryData(me)).toEqual({
      ...publicUser('u1'),
      email: 'me@example.com',
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['users', 'by-username'],
    })
  })

  it('gives the error toast its message', async () => {
    api.PUT.mockResolvedValue({ data: undefined, error: new Error('no') })
    const { client, result } = renderWithClient(useUpdateUser)

    await act(() => result.current.mutateAsync(rename).catch(() => undefined))

    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Failed to update profile',
    })
  })
})

describe('useUploadUserAvatar', () => {
  const avatar = new File(['png'], 'me.png', { type: 'image/png' })

  it('posts the file as form data and writes the new avatar into the signed-in user', async () => {
    api.upload.mockResolvedValue(
      new Response(JSON.stringify({ ...userRow('u1'), avatar: '/a.png' }), {
        status: 200,
      }),
    )
    const { client, result } = renderWithClient(useUploadUserAvatar)
    client.setQueryData(me, signedIn)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const saved = await act(() => result.current.mutateAsync(avatar))

    const url: string = api.upload.mock.calls[0]?.[0]
    const init: RequestInit = api.upload.mock.calls[0]?.[1]
    const body = init.body
    expect(url).toBe(getApiUrl('/api/v1/users/avatar'))
    expect(init.method).toBe('POST')
    expect(body).toBeInstanceOf(FormData)
    expect(body instanceof FormData && body.get('avatar')).toBe(avatar)
    expect(saved).toEqual({ ...publicUser('u1'), avatar: '/a.png' })
    expect(client.getQueryData(me)).toMatchObject({
      avatar: '/a.png',
      email: 'me@example.com',
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['users', 'by-username'],
    })
  })

  it('fails with the API status, keeps the signed-in user and names the toast', async () => {
    api.upload.mockResolvedValue(new Response(null, { status: 413 }))
    const { client, result } = renderWithClient(useUploadUserAvatar)
    client.setQueryData(me, signedIn)

    const error = await act(() =>
      result.current.mutateAsync(avatar).catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 413 })
    expect(client.getQueryData(me)).toEqual(signedIn)
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Failed to upload avatar',
    })
  })
})
