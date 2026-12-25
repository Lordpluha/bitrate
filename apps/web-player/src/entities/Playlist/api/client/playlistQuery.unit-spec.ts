import { QueryClient, type QueryKey } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'

/** Mirrors openapi-react-query: the key is the method, path and request init. */
vi.mock('@shared/api/client', () => ({
  queryOptions: (method: string, path: string, init: unknown) => ({
    queryKey: [method, path, init],
  }),
}))

import {
  invalidateMyPlaylists,
  invalidatePlaylistDetail,
  invalidatePlaylistLists,
  playlistQueryKeys,
} from './playlistQuery'

const listKey = [...playlistQueryKeys.lists, { query: { page: 1 } }] as const

const seedClient = () => {
  const client = new QueryClient()
  const keys: Record<string, QueryKey> = {
    list: listKey,
    mine: playlistQueryKeys.mine(),
    first: playlistQueryKeys.detail('playlist-1'),
    second: playlistQueryKeys.detail('playlist-2'),
  }
  for (const key of Object.values(keys)) client.setQueryData(key, { ok: true })
  const invalidated = () =>
    Object.entries(keys)
      .filter(([, key]) => client.getQueryState(key)?.isInvalidated)
      .map(([name]) => name)
  return { client, invalidated }
}

describe('playlistQueryKeys', () => {
  it('keys my playlists by the /playlists/me endpoint', () => {
    expect(playlistQueryKeys.mine()).toEqual([
      'get',
      '/api/v1/playlists/me',
      {},
    ])
  })

  it('keys a playlist detail by its id', () => {
    expect(playlistQueryKeys.detail('playlist-1')).toEqual([
      'get',
      '/api/v1/playlists/{id}',
      { params: { path: { id: 'playlist-1' } } },
    ])
  })

  it('gives different playlists different detail keys', () => {
    expect(playlistQueryKeys.detail('playlist-1')).not.toEqual(
      playlistQueryKeys.detail('playlist-2'),
    )
  })
})

describe('playlist invalidation', () => {
  it('invalidates every playlist list and nothing else', async () => {
    const { client, invalidated } = seedClient()

    await invalidatePlaylistLists(client)

    expect(invalidated()).toEqual(['list'])
  })

  it('invalidates only my playlists', async () => {
    const { client, invalidated } = seedClient()

    await invalidateMyPlaylists(client)

    expect(invalidated()).toEqual(['mine'])
  })

  it('invalidates only the requested playlist detail', async () => {
    const { client, invalidated } = seedClient()

    await invalidatePlaylistDetail(client, 'playlist-2')

    expect(invalidated()).toEqual(['second'])
  })
})
