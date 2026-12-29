import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'

const mutateAsync = vi.hoisted(() =>
  vi.fn<(trackId: string) => Promise<void>>(),
)

vi.mock('@entities/History', () => ({
  useRecordListeningHistory: () => ({ mutateAsync }),
}))

import {
  RECORD_RETRY_DELAY_MS,
  useRecordListenedTrack,
} from './useRecordListenedTrack'

const START = new Date('2026-10-16T10:00:00.000Z').getTime()

const renderAt = (currentTime: number) =>
  renderHook(
    ({ currentTime }) =>
      useRecordListenedTrack({ currentTime, trackId: 'track-1' }),
    { initialProps: { currentTime } },
  )

/** Lets the rejected request settle before the next playback tick. */
const settle = () => act(async () => undefined)

/** Fails the first request with `error`, then plays on past the retry pause. */
const callsAfterFailure = async (error: unknown) => {
  mutateAsync.mockRejectedValueOnce(error).mockResolvedValue(undefined)
  const { rerender } = renderAt(15)
  await waitFor(() => expect(mutateAsync).toHaveBeenCalledOnce())
  await settle()

  vi.setSystemTime(START + RECORD_RETRY_DELAY_MS)
  rerender({ currentTime: 20 })
  await settle()

  return mutateAsync.mock.calls.length
}

describe('useRecordListenedTrack failure handling', () => {
  beforeEach(() => {
    mutateAsync.mockReset()
    vi.useFakeTimers({ now: START, toFake: ['Date'] })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('does not record a track heard for less than the threshold', async () => {
    mutateAsync.mockResolvedValue(undefined)
    const { rerender } = renderAt(0)
    rerender({ currentTime: 14.9 })
    await settle()

    expect(mutateAsync).not.toHaveBeenCalled()
  })

  it.each([
    ['a server error', new ApiRequestError('Bad Gateway', 502)],
    ['a 500 response', new ApiRequestError('Internal Server Error', 500)],
    ['a request timeout', new ApiRequestError('Request Timeout', 408)],
    ['a status below 400', new ApiRequestError('Redirected', 399)],
    [
      'a non-API error carrying a 4xx status',
      Object.assign(new Error('Not Found'), { status: 404 }),
    ],
  ])('retries after %s', async (_, error) => {
    expect(await callsAfterFailure(error)).toBe(2)
  })

  it.each([
    ['a 400 response', new ApiRequestError('Bad Request', 400)],
    ['a 499 response', new ApiRequestError('Client Closed Request', 499)],
  ])('gives up after %s', async (_, error) => {
    expect(await callsAfterFailure(error)).toBe(1)
  })
})
