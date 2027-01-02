import { describe, expect, it } from '@jest/globals'
import { genreSlug, matchGenreTags, splitGenreTags } from '.'

const catalogue = [
  { slug: 'drum-and-bass', name: 'Drum & Bass' },
  { slug: 'house', name: 'House' },
  { slug: 'hip-hop', name: 'Hip-Hop' },
  { slug: 'r-and-b', name: 'R&B' },
  { slug: 'dubstep', name: 'Dubstep' },
  { slug: 'electronic', name: 'Electronic' },
  { slug: 'lo-fi-beats', name: 'Lo-fi' },
]
const slugs = (tags: string[]) => matchGenreTags(tags, catalogue).map(({ slug }) => slug)

describe('genreSlug', () => {
  it.each([
    ['Drum & Bass', 'drum-and-bass'],
    ["Drum 'n' Bass", 'drum-and-bass'],
    ['R&B', 'r-and-b'],
    ['  Hip Hop!  ', 'hip-hop'],
    ['Électro', 'electro'],
    ["Rock  'n'  Roll", 'rock-and-roll'],
    ['Hip -- Hop', 'hip-hop'],
    ['--Trap--', 'trap'],
    ['!?', ''],
  ])('slugs %p as %p', (name, slug) => expect(genreSlug(name)).toBe(slug))
})

describe('splitGenreTags', () => {
  it('splits multi-value fields and drops duplicates, blanks and comments', () => {
    const comment = 'x'.repeat(65)
    expect(splitGenreTags(['Electronic; House', 'house', ' ', `Dubstep/${comment}`])).toEqual([
      'Electronic',
      'House',
      'Dubstep',
    ])
  })

  it('keeps a tag of exactly 64 characters, trimmed of spaces and control characters', () => {
    const longest = 'x'.repeat(64)
    expect(splitGenreTags([longest, '  House\u0000 '])).toEqual([longest, 'House'])
  })

  it('keeps at most eight tags', () => {
    const many = Array.from({ length: 12 }, (_, index) => `Genre ${index}`)
    expect(splitGenreTags(many)).toHaveLength(8)
  })
})

describe('matchGenreTags', () => {
  it('matches by slug, by name and through aliases', () => {
    expect(slugs(['Drum n Bass', 'R & B', 'Lo-fi', 'hiphop', 'DnB'])).toEqual([
      'drum-and-bass',
      'r-and-b',
      'lo-fi-beats',
      'hip-hop',
    ])
  })

  it('falls back to the most specific known suffix', () => {
    expect(slugs(['Future House', 'Melodic Dubstep'])).toEqual(['house', 'dubstep'])
  })

  it('never turns "and" phrases into a broader genre', () => {
    expect(slugs(['Drum & Bass'])).toEqual(['drum-and-bass'])
    expect(matchGenreTags(['Drum & Bass'], [{ slug: 'bass', name: 'Bass' }])).toEqual([])
  })

  it('prefers the genre that owns the slug over one that is only named like it', () => {
    const owner = { slug: 'house', name: 'House Music' }
    const namesake = { slug: 'classic-house', name: 'House' }
    expect(matchGenreTags(['House'], [namesake, owner])).toEqual([owner])
  })

  it('matches nothing for a tag without letters, even against an unnamed genre', () => {
    expect(matchGenreTags(['!?'], [{ slug: '', name: '' }])).toEqual([])
  })

  it('ignores tags the catalogue does not know', () => {
    expect(slugs(['Polka', 'Vaporwave'])).toEqual([])
  })
})
