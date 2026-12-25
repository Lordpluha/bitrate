import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useWorkspaceLayout } from './useWorkspaceLayout'
import {
  artistId,
  layoutKey,
  renderLayoutHook,
  respond,
  tiles,
} from './useWorkspaceLayout.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function load() {
  const rendered = renderLayoutHook(() =>
    useWorkspaceLayout(artistId, 'dashboard'),
  )
  await waitFor(() =>
    expect(rendered.result.current.status).toMatch(/^(success|error)$/),
  )
  return rendered
}

describe('useWorkspaceLayout', () => {
  it('loads the stored tiles of the page and caches them per artist and page', async () => {
    respond('GET', 200, { tiles })
    const { result, queryClient } = await load()

    expect(result.current.data).toEqual(tiles)
    expect(queryClient.getQueryData(layoutKey)).toEqual(tiles)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/workspace/layouts/{page}',
      {
        params: { path: { page: 'dashboard' } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('returns an empty layout when the artist keeps the default', async () => {
    respond('GET', 200, { tiles: [] })
    const { result } = await load()

    expect(result.current.data).toEqual([])
  })

  it('fails when the API refuses, even with a readable body', async () => {
    respond('GET', 500, { tiles })
    const { result } = await load()

    expect(result.current.error?.message).toBe('layout.error.load')
  })

  it('fails when the API answers with a malformed layout', async () => {
    respond('GET', 200, { tiles: [{ id: 'current' }] })
    const { result } = await load()

    expect(result.current.error?.message).toBe('layout.error.load')
  })
})
