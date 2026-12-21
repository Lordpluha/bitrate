import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), GET: vi.fn(), POST: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: api }))

import { ApiRequestError } from '@shared/api/errors'
import {
  useClearListeningHistory,
  useRecordListeningHistory,
  useRemoveListeningHistoryTrack,
} from './hooks'
import { answer, renderWithClient } from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useRecordListeningHistory', () => {
  it('records the track and refreshes the history', async () => {
    api.POST.mockResolvedValue(answer(201, { recorded: true }))
    const { client, result } = renderWithClient(useRecordListeningHistory)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const outcome = await act(() => result.current.mutateAsync('t1'))

    expect(api.POST).toHaveBeenCalledWith('/api/v1/history/tracks/{trackId}', {
      params: { path: { trackId: 't1' } },
    })
    expect(outcome).toEqual({ recorded: true })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['history'] })
  })

  it('leaves the history alone during a private session', async () => {
    api.POST.mockResolvedValue(answer(201, { recorded: false }))
    const { client, result } = renderWithClient(useRecordListeningHistory)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const outcome = await act(() => result.current.mutateAsync('t1'))

    expect(outcome).toEqual({ recorded: false })
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('fails with the API status and keeps the history', async () => {
    api.POST.mockResolvedValue(answer(500, { recorded: true }))
    const { client, result } = renderWithClient(useRecordListeningHistory)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const error = await act(() =>
      result.current.mutateAsync('t1').catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 500 })
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe('useRemoveListeningHistoryTrack', () => {
  it('removes the track and refreshes the history', async () => {
    api.DELETE.mockResolvedValue(answer(204))
    const { client, result } = renderWithClient(useRemoveListeningHistoryTrack)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync('t1'))

    expect(api.DELETE).toHaveBeenCalledWith(
      '/api/v1/history/tracks/{trackId}',
      { params: { path: { trackId: 't1' } } },
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['history'] })
  })

  it('fails with the API status and gives the toast its message', async () => {
    api.DELETE.mockResolvedValue(answer(404))
    const { client, result } = renderWithClient(useRemoveListeningHistoryTrack)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const error = await act(() =>
      result.current.mutateAsync('t1').catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 404 })
    expect(invalidate).not.toHaveBeenCalled()
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Unable to remove this track from history.',
    })
  })
})

describe('useClearListeningHistory', () => {
  it('clears the history and refreshes it', async () => {
    api.DELETE.mockResolvedValue(answer(204))
    const { client, result } = renderWithClient(useClearListeningHistory)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync())

    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/history')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['history'] })
  })

  it('fails with the API status and gives the toast its message', async () => {
    api.DELETE.mockResolvedValue(answer(500))
    const { client, result } = renderWithClient(useClearListeningHistory)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const error = await act(() =>
      result.current.mutateAsync().catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 500 })
    expect(invalidate).not.toHaveBeenCalled()
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Unable to clear listening history.',
    })
  })
})
