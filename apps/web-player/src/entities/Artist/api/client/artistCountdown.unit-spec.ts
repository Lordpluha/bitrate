import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: api }))

import { useArtistCountdown } from './artistCountdown'
import { answer, renderWithClient } from './hooks.fixtures'

const countdown = {
  cover: null,
  releaseAt: '2026-12-24T00:00:00.000Z',
  releaseId: 'r1',
  title: 'Winter',
}

describe('useArtistCountdown', () => {
  beforeEach(() => {
    api.GET.mockReset()
  })

  it("loads the artist's countdown and caches it under the artist", async () => {
    api.GET.mockResolvedValue(answer(200, { countdown }))
    const { client, result } = renderWithClient(() =>
      useArtistCountdown({ artistId: 'ar1' }),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(countdown)
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/{id}/countdown', {
      params: { path: { id: 'ar1' } },
    })
    expect(client.getQueryData(['artists', 'countdown', 'ar1'])).toEqual(
      countdown,
    )
  })

  it('returns null when the artist counts down to nothing', async () => {
    api.GET.mockResolvedValue(answer(200, { countdown: null }))
    const { result } = renderWithClient(() =>
      useArtistCountdown({ artistId: 'ar1' }),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toBeNull()
  })

  it('rejects a countdown without a release time', async () => {
    const { releaseAt: _releaseAt, ...incomplete } = countdown
    api.GET.mockResolvedValue(answer(200, { countdown: incomplete }))
    const { result } = renderWithClient(() =>
      useArtistCountdown({ artistId: 'ar1' }),
    )

    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('waits for an artist before asking the API', () => {
    const { result } = renderWithClient(() =>
      useArtistCountdown({ artistId: '' }),
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('fails with the API status when the countdown cannot be read', async () => {
    api.GET.mockResolvedValue(answer(404, { countdown }))
    const { result } = renderWithClient(() =>
      useArtistCountdown({ artistId: 'ar1' }),
    )

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toMatchObject({ status: 404 })
  })
})
