import { describe, expect, it } from '@jest/globals'
import { type ReleaseContext, toReleaseFacts } from './release-context'

const DATE = new Date('2026-09-26T18:00:00Z')
const genre = (name: string) => ({ genre: { name } })

const release = {
  title: 'Afterglow',
  type: 'EP',
  scheduledAt: DATE,
  publishedAt: null,
  deletedAt: null,
  territories: [{ countryCode: 'UA' }, { countryCode: 'PL' }],
  trackDrafts: [
    { title: 'Intro', genres: [genre('Ambient'), genre('House')] },
    { title: 'Night Drive', genres: [genre('House'), genre('Techno')] },
  ],
  owner: { id: 'artist-1', username: 'demo', bio: 'From Kyiv', promotionProfile: null },
} as unknown as ReleaseContext

describe('toReleaseFacts', () => {
  it('lists track titles, distinct genres and territories of the release', () => {
    expect(toReleaseFacts(release)).toEqual({
      title: 'Afterglow',
      type: 'EP',
      releaseDate: DATE,
      isOut: false,
      trackTitles: ['Intro', 'Night Drive'],
      genres: ['Ambient', 'House', 'Techno'],
      territories: ['UA', 'PL'],
      artistName: 'demo',
      bio: 'From Kyiv',
    })
  })

  it('marks a published release as out', () => {
    const facts = toReleaseFacts({ ...release, scheduledAt: null, publishedAt: DATE })
    expect(facts).toMatchObject({ releaseDate: DATE, isOut: true })
  })

  it('has no facts for a release without any date', () => {
    expect(toReleaseFacts({ ...release, scheduledAt: null })).toBeNull()
  })
})
