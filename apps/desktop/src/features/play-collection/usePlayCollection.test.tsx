import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlaybackContext } from '@/entities/player/model/types'
import { type PlayerState, usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { toPlayerTrack } from '@/entities/track/model/toPlayerTrack'
import type { Track } from '@/shared/api/schemas/catalog'
import type { ArtistRef } from '@/shared/api/schemas/common'
import { type PlayCollectionInput, usePlayCollection } from './usePlayCollection'

type CollectionState = ReturnType<typeof usePlayCollection>
type Latest = { current?: CollectionState }
type PlayTracks = PlayerState['playTracks']

const mocks = vi.hoisted(() => ({
  togglePlayback: vi.fn<() => void>(),
  resolveTrackArtists: vi.fn<() => Promise<Map<string, ArtistRef>>>(),
}))

vi.mock('@/entities/player/model/togglePlayback', () => ({
  togglePlayback: mocks.togglePlayback,
}))
vi.mock('@/entities/track/model/resolveTrackArtists', () => ({
  resolveTrackArtists: mocks.resolveTrackArtists,
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const initial = usePlayerStore.getState()
const ALBUM: PlaybackContext = { kind: 'album', id: 'al1', name: 'Signals' }
const ARTIST: ArtistRef = { id: 'a1', username: 'nova', avatar: null }
const TRACKS: Track[] = [
  { id: 't1', title: 'One', cover: null, artistId: 'a1', duration: 100 },
  { id: 't2', title: 'Two', cover: null, artistId: 'a1', duration: 120 },
]
const COVER = 'cover.webp'

let playTracks = vi.fn<PlayTracks>()
let client: QueryClient
let unmount: () => void = () => undefined
let rerender: (input: PlayCollectionInput) => Promise<void> = async () => undefined

beforeEach(() => {
  playTracks = vi.fn<PlayTracks>()
  usePlayerStore.setState({ ...initial, playTracks }, true)
  client = new QueryClient()
  mocks.resolveTrackArtists.mockResolvedValue(new Map([['a1', ARTIST]]))
})

afterEach(() => {
  unmount()
  client.clear()
  usePlayerStore.setState(initial, true)
  mocks.togglePlayback.mockReset()
  mocks.resolveTrackArtists.mockReset()
})

const Probe = ({ latest, input }: { latest: Latest; input: PlayCollectionInput }) => {
  latest.current = usePlayCollection(input)
  return null
}

const renderCollection = async (input: PlayCollectionInput) => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  rerender = async (next) => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <Probe latest={latest} input={next} />
        </QueryClientProvider>,
      )
    })
  }
  await rerender(input)
  unmount = () => act(() => root.unmount())
  return () => {
    if (!latest.current) throw new Error('usePlayCollection did not render')
    return latest.current
  }
}

const setPlayer = (context: PlaybackContext | null, status: PlayerState['status']) =>
  act(() => usePlayerStore.setState({ context, status }))

describe('usePlayCollection state', () => {
  it('is neither current nor playing when nothing is queued', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    expect(read().isCurrent).toBe(false)
    expect(read().isPlaying).toBe(false)
  })

  it('is current and playing while its own collection plays', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    setPlayer({ ...ALBUM, name: 'Renamed' }, 'playing')
    expect(read().isCurrent).toBe(true)
    expect(read().isPlaying).toBe(true)
  })

  it('is current but not playing while its collection is paused', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    setPlayer(ALBUM, 'paused')
    expect(read().isCurrent).toBe(true)
    expect(read().isPlaying).toBe(false)
  })

  it('is not current when another album plays', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    setPlayer({ ...ALBUM, id: 'al2' }, 'playing')
    expect(read().isCurrent).toBe(false)
    expect(read().isPlaying).toBe(false)
  })

  it('is not current when a playlist with the same id plays', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    setPlayer({ ...ALBUM, kind: 'playlist' }, 'playing')
    expect(read().isCurrent).toBe(false)
  })
})

describe('usePlayCollection playFrom', () => {
  it('queues every track from the chosen index with resolved artists and the fallback cover', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS, fallbackCover: COVER })
    await act(() => read().playFrom(1))
    const artists = new Map([['a1', ARTIST]])
    expect(playTracks).toHaveBeenCalledExactlyOnceWith({
      tracks: TRACKS.map((track) => toPlayerTrack(track, artists, COVER)),
      startIndex: 1,
      context: ALBUM,
    })
    expect(playTracks.mock.calls[0]?.[0].tracks[0]?.artists[0]?.name).toBe('nova')
    expect(playTracks.mock.calls[0]?.[0].tracks[0]?.coverUrl).not.toBeNull()
  })

  it('starts from the first track by default', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    await act(() => read().playFrom())
    expect(playTracks.mock.calls[0]?.[0].startIndex).toBe(0)
  })

  it('does nothing for an empty collection', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: [] })
    await act(() => read().playFrom(0))
    expect(mocks.resolveTrackArtists).not.toHaveBeenCalled()
    expect(playTracks).not.toHaveBeenCalled()
  })

  it('plays the latest tracks after they change', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    const firstOnly = TRACKS.slice(0, 1)
    await rerender({ context: ALBUM, tracks: firstOnly })
    await act(() => read().playFrom(0))
    expect(playTracks.mock.calls[0]?.[0].tracks.map(({ id }) => id)).toEqual(['t1'])
  })
})

describe('usePlayCollection toggle', () => {
  it('starts the collection from the top when another one is queued', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    await act(async () => read().toggle())
    await vi.waitFor(() => expect(playTracks).toHaveBeenCalledOnce())
    expect(playTracks.mock.calls[0]?.[0].startIndex).toBe(0)
    expect(mocks.togglePlayback).not.toHaveBeenCalled()
  })

  it('pauses or resumes instead of restarting the current collection', async () => {
    const read = await renderCollection({ context: ALBUM, tracks: TRACKS })
    setPlayer(ALBUM, 'playing')
    await act(async () => read().toggle())
    expect(mocks.togglePlayback).toHaveBeenCalledOnce()
    expect(playTracks).not.toHaveBeenCalled()
  })
})
