import { act, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useReleaseWrite } from './useReleaseRights'
import {
  artistId,
  isInvalidated,
  listingScopes,
  otherArtistId,
  otherReleaseId,
  releaseId,
  renderWithClient,
  seed,
} from './useReleaseRights.fixture'
import { releaseWorkspaceKey } from './useReleaseWorkspace'

interface Request {
  id: string
  title: string
}

const request: Request = { id: releaseId, title: 'Night Signal' }
const workspace = releaseWorkspaceKey(artistId, releaseId)
const listings = listingScopes.map((scope) => ['releases', artistId, scope])
const untouched = [
  ['releases', artistId, 'analytics'],
  ['releases', artistId, 'notifications'],
  releaseWorkspaceKey(artistId, otherReleaseId),
  ['releases', otherArtistId, 'catalogue'],
  releaseWorkspaceKey(otherArtistId, releaseId),
]

function mount(write: (request: Request) => Promise<string>) {
  const rendered = renderWithClient(() => useReleaseWrite(artistId, write))
  seed(rendered.client, [workspace, ...listings, ...untouched])
  return rendered
}

describe('useReleaseWrite', () => {
  it('sends the request and answers what the write confirmed', async () => {
    const write = vi.fn((_request: Request) => Promise.resolve('saved'))
    const { result } = mount(write)

    let answer: string | undefined
    await act(async () => {
      answer = await result.current.mutateAsync(request)
    })

    expect(answer).toBe('saved')
    expect(write).toHaveBeenCalledOnce()
    expect(write.mock.calls[0]?.[0]).toEqual(request)
  })

  it('refreshes this release workspace after a confirmed write', async () => {
    const { client, result } = mount(() => Promise.resolve('saved'))
    await act(async () => {
      await result.current.mutateAsync(request)
    })
    expect(isInvalidated(client, workspace)).toBe(true)
  })

  it.each(listingScopes)(
    'refreshes the artist %s listing after a confirmed write',
    async (scope) => {
      const { client, result } = mount(() => Promise.resolve('saved'))
      await act(async () => {
        await result.current.mutateAsync(request)
      })
      expect(isInvalidated(client, ['releases', artistId, scope])).toBe(true)
    },
  )

  it('leaves caches that do not show this release alone', async () => {
    const { client, result } = mount(() => Promise.resolve('saved'))
    await act(async () => {
      await result.current.mutateAsync(request)
    })
    for (const key of untouched) expect(isInvalidated(client, key)).toBe(false)
  })

  it('fails once, without retrying or refreshing anything', async () => {
    const write = vi.fn(() => Promise.reject(new Error('release.error.stale')))
    const { client, result } = mount(write)

    act(() => {
      result.current.mutate(request)
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('release.error.stale')
    expect(write).toHaveBeenCalledOnce()
    expect(isInvalidated(client, workspace)).toBe(false)
    for (const key of listings) expect(isInvalidated(client, key)).toBe(false)
  })
})
