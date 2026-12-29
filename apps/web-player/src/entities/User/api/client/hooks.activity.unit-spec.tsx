import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock(
  '@shared/api/client',
  async () => (await import('./hooks.fixtures')).apiClientMock,
)

import { ApiRequestError } from '@shared/api/errors'
import { useFollowingActivity } from './hooks'
import { answer, api, renderWithClient } from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
  api.GET.mockReset()
})

const activityRow = {
  listenedAt: '2026-10-14T10:00:00.000Z',
  track: {
    artist: { username: 'band' },
    artistId: 'a1',
    cover: null,
    id: 't1',
    title: 'Song',
  },
  user: { avatar: null, id: 'u1', username: 'friend' },
}

describe('useFollowingActivity', () => {
  it('loads what followed people last played by default', async () => {
    api.GET.mockResolvedValue(answer(200, [activityRow]))
    const { result } = renderWithClient(() => useFollowingActivity())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/me/following/activity')
    expect(result.current.data?.[0]?.listenedAt).toEqual(
      new Date('2026-10-14T10:00:00.000Z'),
    )
  })

  it('fails with the API status when the feed cannot be read', async () => {
    api.GET.mockResolvedValue(answer(500))
    const { result } = renderWithClient(() => useFollowingActivity())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(ApiRequestError)
    expect(result.current.error).toMatchObject({ status: 500 })
  })

  it('does not ask the API while disabled', () => {
    const { result } = renderWithClient(() => useFollowingActivity(false))

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })
})
