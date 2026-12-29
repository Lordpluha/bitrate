import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LibrarySection } from '@/views/Library/model/library.types'
import { fakeQueries, resetFakeQueries } from './useLibraryData.fixtures'

vi.mock(
  '@/entities/Album',
  async () => (await import('./useLibraryData.fixtures')).albumModuleMock,
)
vi.mock(
  '@/entities/Playlist',
  async () => (await import('./useLibraryData.fixtures')).playlistModuleMock,
)
vi.mock(
  '@/entities/Track',
  async () => (await import('./useLibraryData.fixtures')).trackModuleMock,
)

import { useLibraryData } from '@/views/Library/model/useLibraryData'

const render = (activeSection: LibrarySection) =>
  renderHook(() =>
    useLibraryData({ activeSection, query: '', sortMode: 'recent' }),
  ).result.current

const sections: LibrarySection[] = ['playlists', 'liked', 'albums']

/** Marks only `pending` as loading and only `failing` as errored. */
const setStates = (
  pending: LibrarySection | null,
  failing: LibrarySection | null,
) => {
  fakeQueries.playlists.isLoading = pending === 'playlists'
  fakeQueries.liked.isPending = pending === 'liked'
  fakeQueries.albums.isPending = pending === 'albums'
  fakeQueries.playlists.isError = failing === 'playlists'
  fakeQueries.liked.isError = failing === 'liked'
  fakeQueries.albums.isError = failing === 'albums'
}

const refetchOf = (section: LibrarySection) =>
  section === 'playlists'
    ? fakeQueries.playlists.refetch
    : section === 'liked'
      ? fakeQueries.liked.refetch
      : fakeQueries.albums.refetch

describe('useLibraryData status', () => {
  beforeEach(() => {
    resetFakeQueries()
  })

  it('is settled and error-free when nothing loads or fails', () => {
    for (const section of sections) {
      expect(render(section)).toMatchObject({
        isError: false,
        isPending: false,
      })
    }
  })

  it.each(sections)('is pending only while the %s section loads', (active) => {
    for (const loading of sections) {
      setStates(loading, null)

      expect(render(active).isPending).toBe(loading === active)
    }
  })

  it.each(sections)('shows an error only when %s fails', (active) => {
    for (const failing of sections) {
      setStates(null, failing)

      expect(render(active).isError).toBe(failing === active)
    }
  })

  it.each(sections)('retries only the %s query', (active) => {
    render(active).refetch()

    for (const section of sections) {
      expect(refetchOf(section)).toHaveBeenCalledTimes(
        section === active ? 1 : 0,
      )
    }
  })

  it('returns every list next to the status', () => {
    expect(render('playlists')).toEqual({
      albums: [],
      isError: false,
      isPending: false,
      playlists: [],
      refetch: expect.any(Function),
      tracks: [],
    })
  })
})
