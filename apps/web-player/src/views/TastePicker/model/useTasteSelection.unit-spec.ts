import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useTasteSelection } from './useTasteSelection'

const genre = (id: string) => ({
  color: null,
  cover: null,
  id,
  name: id,
  slug: `${id}-slug`,
})

const picker = {
  artists: [],
  followedArtistIds: ['a1'],
  genres: [genre('g1'), genre('g2')],
  pickedGenreIds: ['g1'],
  status: 'DONE' as const,
}

describe('useTasteSelection', () => {
  it('starts from earlier picks and names their genres for the artist query', () => {
    const { result } = renderHook(() => useTasteSelection())

    act(() => result.current.adoptEarlierPicks(picker))

    expect(result.current.genreIds).toEqual(['g1'])
    expect(result.current.artistIds).toEqual(['a1'])
    expect(result.current.genreSlugs).toEqual(['g1-slug'])
  })

  it('keeps what the listener changed when the picker answers again', () => {
    const { result } = renderHook(() => useTasteSelection())
    act(() => result.current.adoptEarlierPicks(picker))

    act(() => result.current.toggleGenre(genre('g2')))
    act(() => result.current.toggleArtist('a1'))
    act(() => result.current.adoptEarlierPicks(picker))

    expect(result.current.genreIds).toEqual(['g1', 'g2'])
    expect(result.current.genreSlugs).toEqual(['g1-slug', 'g2-slug'])
    expect(result.current.artistIds).toEqual([])
  })

  it('stops adding genres at the limit but still lets one be removed', () => {
    const { result } = renderHook(() => useTasteSelection())
    for (let index = 0; index < 11; index += 1) {
      act(() => result.current.toggleGenre(genre(`g${index}`)))
    }

    expect(result.current.genreIds).toHaveLength(10)
    expect(result.current.isGenreLimitReached).toBe(true)

    act(() => result.current.toggleGenre(genre('g0')))

    expect(result.current.genreIds).toHaveLength(9)
    expect(result.current.isGenreLimitReached).toBe(false)
  })
})
