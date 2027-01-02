import { genreSlug } from '@common/genres'
import { describe, expect, it } from '@jest/globals'
import { AUDIOSET_GENRES } from './audioset-genres'
import { pickGenres } from './pick-genres'

/** Model output with the given scores and everything else far below the threshold. */
const scores = (given: Record<number, number>) =>
  Float32Array.from({ length: 527 }, (_, index) => given[index] ?? -9)
const [HOUSE, TECHNO, TRANCE, DUBSTEP, GUITAR] = [240, 241, 247, 242, 140]

describe('pickGenres', () => {
  it('returns the strongest three genres, strongest first', () => {
    const window = scores({ [TECHNO]: 0, [HOUSE]: 1, [DUBSTEP]: -2, [TRANCE]: -1 })
    expect(pickGenres([window])).toEqual(['House', 'Techno', 'Trance'])
  })

  it('counts a genre with its best excerpt', () => {
    const intro = scores({ [HOUSE]: -2 })
    const drop = scores({ [HOUSE]: -8, [DUBSTEP]: 1 })
    expect(pickGenres([intro, drop])).toEqual(['Dubstep', 'House'])
  })

  it('ignores labels that are no genre and scores that are noise', () => {
    expect(pickGenres([scores({ [GUITAR]: 5, [HOUSE]: -3.5, [TECHNO]: -3.6 })])).toEqual(['House'])
  })

  it('hears nothing without a window or with a truncated one', () => {
    expect(pickGenres([])).toEqual([])
    expect(pickGenres([new Float32Array(10)])).toEqual([])
  })
})

describe('AUDIOSET_GENRES', () => {
  it('pairs the model indices with genre names', () => {
    expect(
      Object.entries(AUDIOSET_GENRES).map(([index, tag]) => `${index} ${genreSlug(tag)}`),
    ).toMatchSnapshot()
  })
})
