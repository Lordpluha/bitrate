import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlaybackContext } from '@/entities/player/model/types'
import { type PlayerState, usePlayerStore } from '@/entities/player/model/usePlayerStore'
import type { Track } from '@/shared/api/schemas/catalog'
import type { ArtistRef } from '@/shared/api/schemas/common'
import { usePlayTrackIds } from './usePlayTrackIds'

type FetchTrack = (id: string) => Promise<Track>
type FetchArtist = (id: string) => Promise<ArtistRef>
type PlayTrackIds = ReturnType<typeof usePlayTrackIds>

const fetchTrack = vi.hoisted(() => vi.fn<FetchTrack>())
const fetchArtist = vi.hoisted(() => vi.fn<FetchArtist>())

vi.mock('@/entities/track/api/trackQuery', () => ({
  trackQuery: (id: string) => ({
    queryKey: ['tracks', 'by-id', id],
    queryFn: () => fetchTrack(id),
  }),
}))

vi.mock('@/entities/artist/api/artistQuery', () => ({
  artistQuery: (id: string) => ({
    queryKey: ['artists', 'by-id', id],
    queryFn: () => fetchArtist(id),
  }),
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const nova: ArtistRef = { id: 'a1', username: 'Nova', avatar: null }

const track = (id: string): Track => ({
  id,
  title: `Track ${id}`,
  cover: null,
  artistId: 'a1',
  duration: 120,
})

const search: PlaybackContext = { kind: 'search', id: null, name: 'lofi' }

const initial = usePlayerStore.getState()
const playTracks = vi.fn<PlayerState['playTracks']>()

let client: QueryClient
let root: Root | undefined
let play: PlayTrackIds | undefined

const Probe = ({ context }: { context: PlaybackContext }) => {
  play = usePlayTrackIds(context)
  return null
}

const render = (context: PlaybackContext) => {
  act(() =>
    root?.render(createElement(QueryClientProvider, { client }, createElement(Probe, { context }))),
  )
}

const run = async (ids: readonly string[], startId: string) => {
  await act(async () => {
    await play?.(ids, startId)
  })
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  root = createRoot(document.createElement('div'))
  fetchTrack.mockImplementation(async (id) => track(id))
  fetchArtist.mockResolvedValue(nova)
  usePlayerStore.setState({ playTracks })
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  play = undefined
  client.clear()
  fetchTrack.mockReset()
  fetchArtist.mockReset()
  playTracks.mockReset()
  usePlayerStore.setState(initial, true)
})

describe('usePlayTrackIds', () => {
  it('loads every id and plays them from the picked track with its artist credit', async () => {
    render(search)
    await run(['t1', 't2', 't3'], 't2')

    expect(fetchTrack.mock.calls.map(([id]) => id)).toEqual(['t1', 't2', 't3'])
    expect(playTracks).toHaveBeenCalledOnce()
    const input = playTracks.mock.calls[0]?.[0]
    expect(input?.startIndex).toBe(1)
    expect(input?.context).toBe(search)
    expect(input?.tracks.map(({ id }) => id)).toEqual(['t1', 't2', 't3'])
    expect(input?.tracks[0]?.artists).toEqual([{ id: 'a1', name: 'Nova', username: 'Nova' }])
    expect(input?.tracks[0]?.title).toBe('Track t1')
  })

  it('plays from the first track when it is the one picked', async () => {
    render(search)
    await run(['t1', 't2'], 't1')

    expect(playTracks.mock.calls[0]?.[0].startIndex).toBe(0)
  })

  it('skips a track that fails to load and indexes the start among the rest', async () => {
    fetchTrack.mockImplementation(async (id) => {
      if (id === 't1') throw new Error('gone')
      return track(id)
    })
    render(search)
    await run(['t1', 't2', 't3'], 't3')

    const input = playTracks.mock.calls[0]?.[0]
    expect(input?.tracks.map(({ id }) => id)).toEqual(['t2', 't3'])
    expect(input?.startIndex).toBe(1)
  })

  it('plays nothing when the picked track is not among the loaded ones', async () => {
    fetchTrack.mockImplementation(async (id) => {
      if (id === 't2') throw new Error('gone')
      return track(id)
    })
    render(search)
    await run(['t1', 't2'], 't2')

    expect(playTracks).not.toHaveBeenCalled()
  })

  it('plays nothing when the picked id is not in the list', async () => {
    render(search)
    await run(['t1'], 'missing')

    expect(playTracks).not.toHaveBeenCalled()
  })

  it('plays with the latest context after a rerender', async () => {
    const album: PlaybackContext = { kind: 'album', id: 'al1', name: 'Night' }
    render(search)
    render(album)
    await run(['t1'], 't1')

    expect(playTracks.mock.calls[0]?.[0].context).toBe(album)
  })
})
