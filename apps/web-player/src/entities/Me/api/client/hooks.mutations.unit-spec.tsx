import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ GET: vi.fn(), PUT: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ clientFetchClient: api }))

import { ApiRequestError } from '@/shared/api/errors'
import {
  useReadAllNotifications,
  useReadNotification,
  useUpdateMeSettings,
} from './hooks'
import { answer, meSettings, renderWithClient } from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useUpdateMeSettings', () => {
  it('sends the changed settings and caches what the API saved', async () => {
    const saved = { ...meSettings, autoplay: false }
    api.PUT.mockResolvedValue(answer(200, saved))
    const { client, result } = renderWithClient(useUpdateMeSettings)

    const outcome = await act(() =>
      result.current.mutateAsync({ autoplay: false }),
    )

    expect(api.PUT).toHaveBeenCalledWith('/api/v1/me/settings', {
      body: { autoplay: false },
    })
    expect(outcome).toEqual(saved)
    expect(client.getQueryData(['me', 'settings'])).toEqual(saved)
  })

  it('fails with the API status, keeps the cache and names the toast', async () => {
    api.PUT.mockResolvedValue(answer(422, meSettings))
    const { client, result } = renderWithClient(useUpdateMeSettings)

    const error = await act(() =>
      result.current
        .mutateAsync({ autoplay: false })
        .catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 422 })
    expect(client.getQueryData(['me', 'settings'])).toBeUndefined()
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Unable to save this preference.',
    })
  })
})

describe('useReadNotification', () => {
  it('marks one notification read and refreshes the account data', async () => {
    api.PUT.mockResolvedValue(answer(200))
    const { client, result } = renderWithClient(useReadNotification)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync('n1'))

    expect(api.PUT).toHaveBeenCalledWith('/api/v1/me/notifications/{id}/read', {
      params: { path: { id: 'n1' } },
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['me'] })
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toBeUndefined()
  })

  it('sends an empty id when none is given', async () => {
    api.PUT.mockResolvedValue(answer(200))
    const { result } = renderWithClient(useReadNotification)

    await act(() => result.current.mutateAsync(undefined))

    expect(api.PUT).toHaveBeenCalledWith('/api/v1/me/notifications/{id}/read', {
      params: { path: { id: '' } },
    })
  })

  it('fails with the API status and leaves the account data', async () => {
    api.PUT.mockResolvedValue(answer(404))
    const { client, result } = renderWithClient(useReadNotification)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const error = await act(() =>
      result.current.mutateAsync('n1').catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 404 })
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe('useReadAllNotifications', () => {
  it('marks every notification read and refreshes the account data', async () => {
    api.PUT.mockResolvedValue(answer(200))
    const { client, result } = renderWithClient(useReadAllNotifications)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync(undefined))

    expect(api.PUT).toHaveBeenCalledTimes(1)
    expect(api.PUT.mock.calls[0]).toEqual(['/api/v1/me/notifications/read-all'])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['me'] })
  })

  it('fails with the API status and gives the toast its message', async () => {
    api.PUT.mockResolvedValue(answer(500))
    const { client, result } = renderWithClient(useReadAllNotifications)

    const error = await act(() =>
      result.current.mutateAsync(undefined).catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 500 })
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Unable to mark notifications as read.',
    })
  })
})
