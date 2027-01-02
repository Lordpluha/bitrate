import { describe, expect, it } from '@jest/globals'
import { rankGenreSuggestions } from './genre-suggestion-ranking'

const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => ({ id })) as [
  { id: string },
  { id: string },
  { id: string },
  { id: string },
]

describe('rankGenreSuggestions', () => {
  it('orders groups by evidence whatever order they arrive in', () => {
    const groups = [
      { source: 'ARTIST_HISTORY' as const, genres: [c] },
      { source: 'RELEASE' as const, genres: [b] },
      { source: 'FILE_TAG' as const, genres: [a] },
    ]
    expect(rankGenreSuggestions(groups, new Set(), 3)).toEqual([
      { genre: a, source: 'FILE_TAG' },
      { genre: b, source: 'RELEASE' },
      { genre: c, source: 'ARTIST_HISTORY' },
    ])
    expect(groups.map(({ source }) => source)).toEqual(['ARTIST_HISTORY', 'RELEASE', 'FILE_TAG'])
  })

  it('stops at the limit, inside a group as well as between groups', () => {
    const groups = [
      { source: 'FILE_TAG' as const, genres: [a, b, c] },
      { source: 'RELEASE' as const, genres: [d] },
    ]
    expect(rankGenreSuggestions(groups, new Set(), 2).map(({ genre }) => genre)).toEqual([a, b])
    expect(rankGenreSuggestions(groups, new Set(), 3).map(({ genre }) => genre)).toEqual([a, b, c])
  })

  it('lists a genre once, under its strongest source, and never a chosen one', () => {
    const chosen = new Set([d.id])
    const groups = [
      { source: 'FILE_TAG' as const, genres: [d, a] },
      { source: 'RELEASE' as const, genres: [a, b] },
    ]
    expect(rankGenreSuggestions(groups, chosen, 3)).toEqual([
      { genre: a, source: 'FILE_TAG' },
      { genre: b, source: 'RELEASE' },
    ])
    expect(chosen).toEqual(new Set([d.id]))
  })
})
