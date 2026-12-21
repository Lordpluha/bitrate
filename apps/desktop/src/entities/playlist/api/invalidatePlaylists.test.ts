import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it } from 'vitest'
import { invalidatePlaylists } from './invalidatePlaylists'

const client = new QueryClient()

afterEach(() => client.clear())

const isInvalidated = (queryKey: readonly unknown[]) =>
  client.getQueryState(queryKey)?.isInvalidated

describe('invalidatePlaylists', () => {
  it('marks every cached playlist view as stale', async () => {
    client.setQueryData(['playlists', 'mine'], [])
    client.setQueryData(['playlists', 'by-id', 'p1'], {})
    await invalidatePlaylists(client)
    expect(isInvalidated(['playlists', 'mine'])).toBe(true)
    expect(isInvalidated(['playlists', 'by-id', 'p1'])).toBe(true)
  })

  it('leaves queries outside the playlists alone', async () => {
    client.setQueryData(['artists', 'followed'], [])
    await invalidatePlaylists(client)
    expect(isInvalidated(['artists', 'followed'])).toBe(false)
  })
})
