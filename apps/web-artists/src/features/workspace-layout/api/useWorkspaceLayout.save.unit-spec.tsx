import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StoredTile } from '../model/layout'
import { useSaveWorkspaceLayout } from './useWorkspaceLayout'
import {
  artistId,
  failNetwork,
  layoutKey,
  renderLayoutHook,
  respond,
  tiles,
} from './useWorkspaceLayout.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function save(sent: StoredTile[] | null) {
  const rendered = renderLayoutHook(() =>
    useSaveWorkspaceLayout(artistId, 'dashboard'),
  )
  rendered.result.current.mutate(sent)
  await waitFor(() =>
    expect(rendered.result.current.status).toMatch(/^(success|error)$/),
  )
  return rendered
}

const request = {
  params: { path: { page: 'dashboard' } },
  signal: expect.any(AbortSignal),
}

describe('useSaveWorkspaceLayout', () => {
  it('puts the whole arrangement and caches what the API kept', async () => {
    respond('PUT', 200, { tiles })
    const { result, queryClient } = await save(tiles)

    expect(result.current.data).toEqual(tiles)
    expect(clientFetchClient.PUT).toHaveBeenCalledWith(
      '/api/v1/artists/me/workspace/layouts/{page}',
      { ...request, body: { tiles } },
    )
    expect(queryClient.getQueryData(layoutKey)).toEqual(tiles)
  })

  it('deletes the stored arrangement to return to the default', async () => {
    respond('DELETE', 200, { tiles: [] })
    const put = respond('PUT', 200, { tiles })
    const { result, queryClient } = await save(null)

    expect(result.current.isSuccess).toBe(true)
    expect(result.current.data).toEqual([])
    expect(clientFetchClient.DELETE).toHaveBeenCalledWith(
      '/api/v1/artists/me/workspace/layouts/{page}',
      request,
    )
    expect(put).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(layoutKey)).toEqual([])
  })

  it('fails once without retrying when the API refuses', async () => {
    const put = respond('PUT', 500, { tiles })
    const { result, queryClient } = await save(tiles)

    expect(result.current.error?.message).toBe('layout.error.save')
    expect(put).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(layoutKey)).toBeUndefined()
  })

  it('fails when the API answers with a malformed layout', async () => {
    respond('PUT', 200, { tiles: [{ id: 'current' }] })
    const { result } = await save(tiles)

    expect(result.current.error?.message).toBe('layout.error.save')
  })

  it('fails when the API kept a different arrangement', async () => {
    respond('PUT', 200, { tiles: tiles.slice(0, 1) })
    const { result } = await save(tiles)

    expect(result.current.error?.message).toBe('layout.error.save')
  })

  it('fails when a reset leaves tiles stored', async () => {
    respond('DELETE', 200, { tiles })
    const { result } = await save(null)

    expect(result.current.error?.message).toBe('layout.error.save')
  })

  it('reports a save error when the network fails', async () => {
    failNetwork('PUT')
    const { result } = await save(tiles)

    expect(result.current.error?.message).toBe('layout.error.save')
  })
})
