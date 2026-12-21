import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSaveTrackGenres } from './genres'

const patch = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({
  clientFetchClient: { PATCH: patch },
}))

const id = '019a0000-0000-7000-8000-000000000200'
const trackId = '019a0000-0000-7000-8000-000000000301'
const otherTrackId = '019a0000-0000-7000-8000-000000000302'
const expectedUpdatedAt = '2026-10-05T14:50:30.438Z'
const rock = {
  id: '6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f',
  slug: 'rock',
  name: 'Rock',
}
const jazz = {
  id: '7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  slug: 'jazz',
  name: 'Jazz',
}
const soul = {
  id: '8b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
  slug: 'soul',
  name: 'Soul',
}
const release = {
  id,
  title: 'Steel Ball Run',
  type: 'SINGLE',
  status: 'DRAFT',
  upc: null,
  scheduledAt: null,
  createdAt: '2026-10-05T14:50:30.366Z',
  updatedAt: '2026-10-05T14:50:31.000Z',
}
const saved = { release, track: { id: trackId, genres: [rock, jazz] } }
const request = {
  id,
  trackId,
  genreIds: [rock.id, jazz.id],
  expectedUpdatedAt,
}
const UNCONFIRMED = 'release.error.genresUnconfirmed'

function answer(status: number, data?: unknown) {
  patch.mockResolvedValue({
    data,
    error: undefined,
    response: new Response(null, { status }),
  })
}

function save() {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useSaveTrackGenres('artist-1'), { wrapper })
  return hook.result.current.mutateAsync(request)
}

describe('useSaveTrackGenres', () => {
  beforeEach(() => {
    patch.mockReset()
  })

  it('replaces the recording genres and returns the confirmed result', async () => {
    answer(200, saved)
    await expect(save()).resolves.toEqual(saved)
    expect(patch).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/tracks/{trackId}',
      {
        params: { path: { id, trackId } },
        body: { genreIds: request.genreIds, expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('confirms the same genres echoed in another order', async () => {
    const reordered = { ...saved, track: { id: trackId, genres: [jazz, rock] } }
    answer(200, reordered)
    await expect(save()).resolves.toEqual(reordered)
  })

  it('explains an invalid genre selection', async () => {
    answer(400)
    await expect(save()).rejects.toThrow('release.error.genresInvalid')
  })

  it.each([
    ['a body that is not saved genres', { release }],
    [
      'another recording',
      { ...saved, track: { ...saved.track, id: otherTrackId } },
    ],
    [
      'a release that did not advance',
      { ...saved, release: { ...release, updatedAt: expectedUpdatedAt } },
    ],
    [
      'an extra genre',
      { ...saved, track: { id: trackId, genres: [rock, jazz, soul] } },
    ],
    ['a missing genre', { ...saved, track: { id: trackId, genres: [rock] } }],
    [
      'a different genre',
      { ...saved, track: { id: trackId, genres: [rock, soul] } },
    ],
  ])('does not confirm an answer with %s', async (_label, data) => {
    answer(200, data)
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })
})
