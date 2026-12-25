import { describe, expect, it } from 'vitest'
import { buildHeaderSuggestions } from './buildHeaderSuggestions'

const labels = {
  album: 'Album',
  genre: 'Genre',
  playlist: 'Playlist',
  search: 'Search',
  song: 'Song',
  unknown: 'Unknown',
}
type Input = Parameters<typeof buildHeaderSuggestions>[0]

const base: Input = {
  categories: [],
  history: [],
  labels,
  query: 'house',
  results: undefined,
}
const category = (name: string) => ({
  cover: null,
  name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
})
const titles = (input: Partial<Input>) =>
  buildHeaderSuggestions({ ...base, ...input }).map(({ title }) => title)

describe('buildHeaderSuggestions query', () => {
  it.each(['', '   '])('suggests nothing for the blank query %j', (query) => {
    expect(buildHeaderSuggestions({ ...base, query })).toEqual([])
  })

  it('searches for the trimmed query', () => {
    expect(
      buildHeaderSuggestions({
        ...base,
        categories: [category('House')],
        history: ['house music'],
        query: '  house  ',
      }),
    ).toEqual([
      { query: 'house', subtitle: 'Search', title: 'house', type: 'query' },
      {
        query: 'house music',
        subtitle: 'Search',
        title: 'house music',
        type: 'query',
      },
      expect.objectContaining({ title: 'House' }),
    ])
  })
})

describe('buildHeaderSuggestions categories', () => {
  it('leaves out categories unrelated to the query', () => {
    expect(
      titles({ categories: [category('Jazz'), category('Rock')] }),
    ).toEqual(['house'])
  })

  it('matches a category whose name contains the query in any case', () => {
    expect(titles({ categories: [category('Tech HOUSE Party')] })).toEqual([
      'house',
      'Tech HOUSE Party',
    ])
  })

  it('matches a category whose name is part of the query', () => {
    expect(
      titles({ categories: [category('House')], query: 'deep house' }),
    ).toEqual(['deep house', 'House'])
  })

  it('suggests at most two categories', () => {
    expect(
      titles({
        categories: [
          category('House'),
          category('Deep House'),
          category('Acid House'),
        ],
      }),
    ).toEqual(['house', 'House', 'Deep House'])
  })
})
