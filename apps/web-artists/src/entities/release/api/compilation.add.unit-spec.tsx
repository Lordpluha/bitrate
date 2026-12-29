import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAddCompilationTracks } from './compilation'

const post = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({
  clientFetchClient: { POST: post },
}))

const id = '019a0000-0000-7000-8000-000000000200'
const first = '019a0000-0000-7000-8000-000000000301'
const second = '019a0000-0000-7000-8000-000000000302'
const other = '019a0000-0000-7000-8000-000000000303'
const expectedUpdatedAt = '2026-10-05T14:50:30.438Z'
const release = {
  id,
  title: 'Golden Hits',
  type: 'COMPILATION',
  status: 'DRAFT',
  upc: null,
  scheduledAt: null,
  createdAt: '2026-10-05T14:50:30.366Z',
  updatedAt: '2026-10-05T14:50:31.000Z',
}
const request = { id, trackIds: [first, second], expectedUpdatedAt }

function respond(status: number, body: unknown) {
  post.mockResolvedValue({
    data: status < 400 ? body : undefined,
    error: status < 400 ? undefined : body,
    response: new Response(null, { status }),
  })
}

function add() {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useAddCompilationTracks('artist-1'), {
    wrapper,
  })
  return hook.result.current.mutateAsync(request)
}

describe('useAddCompilationTracks', () => {
  beforeEach(() => {
    post.mockReset()
  })

  it('posts the chosen tracks against the expected version', async () => {
    respond(200, { release, trackIds: [first, second] })
    await expect(add()).resolves.toEqual({
      release,
      trackIds: [first, second],
    })
    expect(post).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/compilation-tracks',
      {
        params: { path: { id } },
        body: { trackIds: [first, second], expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it.each([
    ['the body is not an added result', { trackIds: 'all' }],
    [
      'the release is not a compilation',
      { release: { ...release, type: 'ALBUM' } },
    ],
    [
      'the version did not advance',
      { release: { ...release, updatedAt: expectedUpdatedAt } },
    ],
    ['fewer tracks were added', { release, trackIds: [first] }],
    ['other tracks were added', { release, trackIds: [first, other] }],
    [
      'the tracks were added in another order',
      { release, trackIds: [second, first] },
    ],
  ])('does not confirm the write when %s', async (_case, body) => {
    respond(200, { release, trackIds: [first, second], ...body })
    await expect(add()).rejects.toThrow('compilation.saveError')
  })

  it('does not confirm a body without tracks', async () => {
    respond(200, { release, trackIds: [] })
    await expect(add()).rejects.toThrow('compilation.saveError')
  })

  it('explains a recording that is already on the release', async () => {
    respond(409, { code: 'errors.release.audio_duplicate' })
    await expect(add()).rejects.toThrow('release.error.audioDuplicate')
  })

  it('explains any other conflict as a changed compilation', async () => {
    respond(409, { message: 'Release changed' })
    await expect(add()).rejects.toThrow('compilation.conflict')
  })

  it('reports invalid input', async () => {
    respond(400, { message: 'Bad request' })
    await expect(add()).rejects.toThrow('compilation.saveError')
  })
})
