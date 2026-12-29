import { queryOptions } from '@shared/api/client'
import { apiQueryKeys } from '@shared/api/queryKeys'
import { describe, expect, it } from 'vitest'
import {
  DEMO_ARTISTS,
  DEMO_CATEGORIES,
  DEMO_ME,
  DEMO_PLAYLISTS,
} from './demoData'
import type { DemoSeed } from './demoQueryClient'
import { DEMO_SEEDS, resolveDemoQuery } from './demoSeeds'

const seedFor = (key: readonly unknown[]) =>
  DEMO_SEEDS.find(
    (seed: DemoSeed) => JSON.stringify(seed[0]) === JSON.stringify(key),
  )?.[1]

const ALBUM = { id: 'demo-al1', title: 'Afterglow' }

describe('DEMO_SEEDS', () => {
  it('seeds the six landing queries and one detail per artist', () => {
    expect(DEMO_SEEDS).toHaveLength(6 + DEMO_ARTISTS.length)
    for (const seed of DEMO_SEEDS) expect(seed).toHaveLength(2)
  })

  it('signs the demo in as the demo listener', () => {
    expect(seedFor(apiQueryKeys.auth.me)).toBe(DEMO_ME)
  })

  it('starts with the first, second and fourth tracks liked', () => {
    expect(seedFor(apiQueryKeys.tracks.likedAll)).toMatchObject([
      { id: 'demo-t1' },
      { id: 'demo-t2' },
      { id: 'demo-t4' },
    ])
    expect(seedFor(apiQueryKeys.tracks.likedAll)).toHaveLength(3)
  })

  it('starts following the first two artists', () => {
    expect(seedFor(apiQueryKeys.artists.following)).toMatchObject([
      { id: 'ar1' },
      { id: 'ar2' },
    ])
    expect(seedFor(apiQueryKeys.artists.following)).toHaveLength(2)
  })

  it('starts with no liked playlists and the demo own playlists', () => {
    expect(seedFor(apiQueryKeys.playlists.liked)).toEqual([])
    const mine = queryOptions('get', '/api/v1/playlists/me', {}).queryKey
    expect(seedFor(mine)).toBe(DEMO_PLAYLISTS)
  })

  it('seeds the first category page as one complete page', () => {
    expect(seedFor(apiQueryKeys.discovery.categories(1, 100))).toEqual({
      data: DEMO_CATEGORIES,
      limit: 100,
      page: 1,
      total: DEMO_CATEGORIES.length,
    })
  })

  it('seeds every artist page under its detail key', () => {
    for (const artist of DEMO_ARTISTS)
      expect(seedFor(apiQueryKeys.artists.detail(artist.id))).toBe(artist)
  })
})

describe('resolveDemoQuery', () => {
  it('gives every third demo track no album and the rest the demo album', () => {
    const ids = ['demo-t1', 'demo-t2', 'demo-t3', 'demo-t6', 'unknown']
    const albums = resolveDemoQuery(apiQueryKeys.tracks.albums(ids))
    expect(albums).toEqual(
      new Map<string, typeof ALBUM | null>([
        ['demo-t1', ALBUM],
        ['demo-t2', ALBUM],
        ['demo-t3', null],
        ['demo-t6', null],
        ['unknown', ALBUM],
      ]),
    )
  })

  it('answers an empty album list with an empty map', () => {
    expect(resolveDemoQuery(apiQueryKeys.tracks.albums([]))).toEqual(new Map())
  })

  it('leaves every other key unanswered', () => {
    expect(
      resolveDemoQuery(['playlists', 'albums', ['demo-t1']]),
    ).toBeUndefined()
    expect(resolveDemoQuery(['tracks', 'liked', ['demo-t1']])).toBeUndefined()
    expect(resolveDemoQuery(['tracks', 'albums', 'demo-t1'])).toBeUndefined()
    expect(resolveDemoQuery(apiQueryKeys.auth.me)).toBeUndefined()
  })
})
